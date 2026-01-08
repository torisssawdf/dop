import requests
import sys
import json
from datetime import datetime

class TwitchGiveawayAPITester:
    def __init__(self, base_url="https://spin-and-win-13.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else f"{self.api_url}/"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json() if response.content else {}
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                except:
                    print(f"   Response: {response.text[:200]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")

            self.test_results.append({
                "name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": response.status_code,
                "success": success,
                "response_preview": response.text[:100] if response.text else ""
            })

            return success, response.json() if success and response.content else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.test_results.append({
                "name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": "ERROR",
                "success": False,
                "error": str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_get_settings(self):
        """Test getting default settings"""
        return self.run_test("Get Settings", "GET", "settings", 200)

    def test_update_settings(self):
        """Test updating settings"""
        settings_data = {
            "theme": "dark",
            "background_colors": ["#3b0764", "#701a75", "#4c1d95"],
            "primary_color": "#d946ef",
            "secondary_color": "#a855f7",
            "accent_color": "#ec4899",
            "title_gradient": ["#d946ef", "#ec4899"],
            "snowflakes_enabled": True,
            "snowflakes_count": 50,
            "snowflakes_speed": 1.0,
            "snowflakes_size": 1.0,
            "snowflakes_opacity": 0.8,
            "snowflakes_colors": ["#ffffff", "#d946ef", "#a855f7"],
            "obs_mode": False,
            "roulette_sound_url": None,
            "winner_response_time": 20,
            "cooldown_hours": 24,
            "font_family": "Fredoka"
        }
        return self.run_test("Update Settings", "PUT", "settings", 200, settings_data)

    def test_get_participants_empty(self):
        """Test getting participants (should be empty initially)"""
        return self.run_test("Get Participants (Empty)", "GET", "participants", 200)

    def test_add_participant(self):
        """Test adding a participant"""
        participant_data = {
            "username": "testuser123",
            "display_name": "TestUser123",
            "is_vip": False,
            "is_mod": False,
            "is_sub": True
        }
        return self.run_test("Add Participant", "POST", "participants", 200, participant_data)

    def test_get_participants_with_data(self):
        """Test getting participants after adding one"""
        return self.run_test("Get Participants (With Data)", "GET", "participants", 200)

    def test_clear_participants(self):
        """Test clearing all participants"""
        return self.run_test("Clear Participants", "DELETE", "participants", 200)

    def test_get_winners_empty(self):
        """Test getting winners (should be empty initially)"""
        return self.run_test("Get Winners (Empty)", "GET", "winners", 200)

    def test_pick_winner_no_participants(self):
        """Test picking winner with no participants"""
        return self.run_test("Pick Winner (No Participants)", "POST", "pick-winner", 200)

    def test_pick_winner_with_participants(self):
        """Test picking winner with participants"""
        # First add a participant
        participant_data = {
            "username": "winnertest",
            "display_name": "WinnerTest",
            "is_vip": False,
            "is_mod": False,
            "is_sub": False
        }
        self.run_test("Add Participant for Winner Test", "POST", "participants", 200, participant_data)
        
        # Then try to pick winner
        return self.run_test("Pick Winner (With Participants)", "POST", "pick-winner", 200)

    def test_export_winners(self):
        """Test exporting winners to CSV"""
        url = f"{self.api_url}/winners/export"
        self.tests_run += 1
        print(f"\n🔍 Testing Export Winners CSV...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url, timeout=10)
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                print(f"   Content-Type: {response.headers.get('content-type', 'N/A')}")
                print(f"   CSV Preview: {response.text[:100]}...")
            else:
                print(f"❌ Failed - Status: {response.status_code}, Content-Type: {response.headers.get('content-type', 'N/A')}")
                
            self.test_results.append({
                "name": "Export Winners CSV",
                "method": "GET",
                "endpoint": "winners/export",
                "expected_status": 200,
                "actual_status": response.status_code,
                "success": success,
                "response_preview": response.text[:100] if response.text else ""
            })
            
            return success, {}
            
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.test_results.append({
                "name": "Export Winners CSV",
                "method": "GET", 
                "endpoint": "winners/export",
                "expected_status": 200,
                "actual_status": "ERROR",
                "success": False,
                "error": str(e)
            })
            return False, {}

    def test_cooldown_check(self):
        """Test cooldown check for a user"""
        return self.run_test("Check Cooldown", "GET", "cooldown/testuser", 200)

def main():
    print("🚀 Starting Twitch Giveaway API Tests")
    print("=" * 50)
    
    # Setup
    tester = TwitchGiveawayAPITester()
    
    # Run all tests
    test_methods = [
        tester.test_root_endpoint,
        tester.test_get_settings,
        tester.test_update_settings,
        tester.test_get_participants_empty,
        tester.test_add_participant,
        tester.test_get_participants_with_data,
        tester.test_clear_participants,
        tester.test_get_winners_empty,
        tester.test_pick_winner_no_participants,
        tester.test_pick_winner_with_participants,
        tester.test_export_winners,
        tester.test_cooldown_check
    ]
    
    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed. Check the details above.")
        
        # Print failed tests summary
        failed_tests = [t for t in tester.test_results if not t['success']]
        if failed_tests:
            print("\n❌ Failed Tests:")
            for test in failed_tests:
                error_msg = test.get('error', f'Status {test["actual_status"]} (expected {test["expected_status"]})')
                print(f"   - {test['name']}: {error_msg}")
        
        return 1

if __name__ == "__main__":
    sys.exit(main())