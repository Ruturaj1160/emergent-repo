import requests
import sys
import json
from datetime import datetime
import time

class ChatGPTCloneAPITester:
    def __init__(self, base_url="http://localhost:8001/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_user_email = f"test_user_{datetime.now().strftime('%H%M%S')}@example.com"
        self.test_password = "TestPass123!"
        self.test_full_name = "Test User"
        self.conversation_id = None

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected {expected_status})"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'No error details')}"
                except:
                    details += f" - Response: {response.text[:100]}"

            self.log_test(name, success, details)
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "health",
            200
        )
        return success

    def test_user_registration(self):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            201,
            data={
                "email": self.test_user_email,
                "password": self.test_password,
                "full_name": self.test_full_name
            }
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            if 'user' in response:
                self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={
                "email": self.test_user_email,
                "password": self.test_password
            }
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            if 'user' in response:
                self.user_id = response['user']['id']
            print(f"   New token obtained: {self.token[:20]}...")
            return True
        return False

    def test_get_current_user(self):
        """Test get current user endpoint"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        if success and response.get('email') == self.test_user_email:
            return True
        return False

    def test_create_conversation(self):
        """Test creating a conversation"""
        success, response = self.run_test(
            "Create Conversation",
            "POST",
            "conversations",
            201,
            data={"title": "Test Chat"}
        )
        
        if success and 'id' in response:
            self.conversation_id = response['id']
            print(f"   Conversation ID: {self.conversation_id}")
            return True
        return False

    def test_get_conversations(self):
        """Test getting all conversations"""
        success, response = self.run_test(
            "Get Conversations",
            "GET",
            "conversations",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} conversations")
            return True
        return False

    def test_get_conversation_by_id(self):
        """Test getting a specific conversation"""
        if not self.conversation_id:
            self.log_test("Get Conversation by ID", False, "No conversation ID available")
            return False
            
        success, response = self.run_test(
            "Get Conversation by ID",
            "GET",
            f"conversations/{self.conversation_id}",
            200
        )
        
        if success and response.get('id') == self.conversation_id:
            return True
        return False

    def test_update_conversation(self):
        """Test updating a conversation"""
        if not self.conversation_id:
            self.log_test("Update Conversation", False, "No conversation ID available")
            return False
            
        success, response = self.run_test(
            "Update Conversation",
            "PATCH",
            f"conversations/{self.conversation_id}",
            200,
            data={"title": "Updated Test Chat"}
        )
        
        if success and response.get('title') == "Updated Test Chat":
            return True
        return False

    def test_get_messages(self):
        """Test getting messages from a conversation"""
        if not self.conversation_id:
            self.log_test("Get Messages", False, "No conversation ID available")
            return False
            
        success, response = self.run_test(
            "Get Messages",
            "GET",
            f"conversations/{self.conversation_id}/messages",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} messages")
            return True
        return False

    def test_chat_streaming(self):
        """Test chat streaming endpoint"""
        if not self.conversation_id:
            self.log_test("Chat Streaming", False, "No conversation ID available")
            return False
            
        print(f"\n🔍 Testing Chat Streaming...")
        url = f"{self.base_url}/chat/{self.conversation_id}/stream"
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.token}'
        }
        data = {"content": "Hello, this is a test message"}
        
        try:
            response = requests.post(url, json=data, headers=headers, stream=True, timeout=30)
            
            if response.status_code == 200:
                # Check if we get streaming response
                content_received = False
                for line in response.iter_lines(decode_unicode=True):
                    if line.startswith('data: '):
                        try:
                            data_part = json.loads(line[6:])  # Remove 'data: ' prefix
                            if 'content' in data_part:
                                content_received = True
                                print(f"   Received streaming content: {data_part['content'][:50]}...")
                            if data_part.get('done'):
                                print("   Streaming completed")
                                break
                        except json.JSONDecodeError:
                            continue
                    # Break after reasonable time to avoid hanging
                    if content_received:
                        break
                
                if content_received:
                    self.log_test("Chat Streaming", True, "Streaming response received")
                    return True
                else:
                    self.log_test("Chat Streaming", False, "No streaming content received")
                    return False
            else:
                self.log_test("Chat Streaming", False, f"Status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Chat Streaming", False, f"Error: {str(e)}")
            return False

    def test_delete_conversation(self):
        """Test deleting a conversation"""
        if not self.conversation_id:
            self.log_test("Delete Conversation", False, "No conversation ID available")
            return False
            
        success, response = self.run_test(
            "Delete Conversation",
            "DELETE",
            f"conversations/{self.conversation_id}",
            204
        )
        
        if success:
            self.conversation_id = None  # Reset conversation ID
            return True
        return False

    def test_invalid_auth(self):
        """Test endpoints with invalid authentication"""
        original_token = self.token
        self.token = "invalid_token"
        
        success, response = self.run_test(
            "Invalid Auth Test",
            "GET",
            "auth/me",
            401
        )
        
        self.token = original_token  # Restore valid token
        return success

def main():
    print("🚀 Starting ChatGPT Clone API Tests")
    print("=" * 50)
    
    tester = ChatGPTCloneAPITester()
    
    # Test sequence
    tests = [
        ("Health Check", tester.test_health_check),
        ("User Registration", tester.test_user_registration),
        ("User Login", tester.test_user_login),
        ("Get Current User", tester.test_get_current_user),
        ("Create Conversation", tester.test_create_conversation),
        ("Get Conversations", tester.test_get_conversations),
        ("Get Conversation by ID", tester.test_get_conversation_by_id),
        ("Update Conversation", tester.test_update_conversation),
        ("Get Messages", tester.test_get_messages),
        ("Chat Streaming", tester.test_chat_streaming),
        ("Invalid Auth Test", tester.test_invalid_auth),
        ("Delete Conversation", tester.test_delete_conversation),
    ]
    
    # Run all tests
    for test_name, test_func in tests:
        try:
            test_func()
        except Exception as e:
            tester.log_test(test_name, False, f"Exception: {str(e)}")
        
        # Small delay between tests
        time.sleep(0.5)
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())