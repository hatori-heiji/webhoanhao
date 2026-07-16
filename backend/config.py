import os
import base64
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

CLERK_PUBLISHABLE_KEY = os.environ.get("CLERK_PUBLISHABLE_KEY", "")
CLERK_SECRET_KEY = os.environ.get("CLERK_SECRET_KEY", "")
SANITY_PROJECT_ID = os.environ.get("SANITY_PROJECT_ID", "")
SANITY_DATASET = os.environ.get("SANITY_DATASET", "production")
SANITY_TOKEN = os.environ.get("SANITY_TOKEN") or os.environ.get("SANITY_API_TOKEN", "")

# Base JWKS URL setting (can be manually overridden in .env)
_CLERK_JWKS_URL = os.environ.get("CLERK_JWKS_URL", "")

def get_jwks_url():
    global _CLERK_JWKS_URL
    if _CLERK_JWKS_URL:
        return _CLERK_JWKS_URL
    
    if not CLERK_PUBLISHABLE_KEY:
        return "https://api.clerk.com/v1/jwks"
    
    try:
        parts = CLERK_PUBLISHABLE_KEY.split("_")
        if len(parts) >= 3:
            encoded_data = parts[2]
            missing_padding = len(encoded_data) % 4
            if missing_padding:
                encoded_data += '=' * (4 - missing_padding)
            decoded_bytes = base64.b64decode(encoded_data)
            decoded_str = decoded_bytes.decode('utf-8')
            if decoded_str.endswith("$"):
                decoded_str = decoded_str[:-1]
            _CLERK_JWKS_URL = f"https://{decoded_str}/.well-known/jwks.json"
            return _CLERK_JWKS_URL
    except Exception as e:
        print(f"Warning: Error decoding Clerk publishable key for JWKS ({e}). Using global fallback.")
    
    return "https://api.clerk.com/v1/jwks"
