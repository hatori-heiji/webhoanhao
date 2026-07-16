import unittest
import base64
from backend import config
from backend.app import app

class TestChibiHub(unittest.TestCase):
    def setUp(self):
        app.config['TESTING'] = True
        self.client = app.test_client()
        
    def test_config_clerk_decoding(self):
        """Verify Clerk publishable key decoding parses the correct JWKS URL"""
        config.CLERK_PUBLISHABLE_KEY = "pk_test_ZXhhbXBsZS5jbGVyay5hY2NvdW50cy5kZXYk"
        # Reset cached JWKS URL to force recalculation
        config._CLERK_JWKS_URL = ""
        jwks_url = config.get_jwks_url()
        self.assertEqual(jwks_url, "https://example.clerk.accounts.dev/.well-known/jwks.json")
        
    def test_auth_config_route(self):
        """Verify the public auth config API is reachable and returns the publishable key"""
        response = self.client.get('/api/auth/config')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIn("publishableKey", data)
        
    def test_public_stories_route(self):
        """Verify stories list API is public and does not 404"""
        response = self.client.get('/api/stories')
        self.assertIn(response.status_code, [200, 500]) # 500 is possible if Sanity is not configured
        
    def test_public_images_route(self):
        """Verify images list API is public and does not 404"""
        response = self.client.get('/api/images')
        self.assertIn(response.status_code, [200, 500])
        
    def test_public_videos_route(self):
        """Verify videos list API is public and does not 404"""
        response = self.client.get('/api/videos')
        self.assertIn(response.status_code, [200, 500])
        
    def test_protected_routes_guard(self):
        """Verify profile update / retrieval routes are protected by JWT authentication"""
        response = self.client.get('/api/users/me')
        self.assertEqual(response.status_code, 401)
        self.assertIn("error", response.get_json())
        
    def test_admin_routes_guard(self):
        """Verify admin pages are guarded and block unauthorized requests with 401"""
        response = self.client.get('/api/admin/users')
        self.assertEqual(response.status_code, 401)
        self.assertIn("error", response.get_json())

if __name__ == '__main__':
    unittest.main()
