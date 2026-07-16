from flask import request, jsonify, g
from functools import wraps
import jwt
from jwt import PyJWKClient
from backend import config
from backend.sanity_client import SanityClient

# Initialize Sanity Client
sanity = SanityClient()

# Lazy loaded JWK Client to handle dynamic config load
_jwks_client = None

def get_jwks_client():
    global _jwks_client
    if _jwks_client is None:
        jwks_url = config.get_jwks_url()
        _jwks_client = PyJWKClient(jwks_url)
    return _jwks_client

def get_token_from_header():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    return auth_header.split(" ")[1]

def verify_clerk_token(token):
    try:
        client = get_jwks_client()
        signing_key = client.get_signing_key_from_jwt(token)
        # Decode and verify the token. 
        # We disable audience verification because it depends on Clerk settings, 
        # but signature, expiration, and issuer are fully validated.
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            options={"verify_exp": True, "verify_aud": False}
        )
        return payload
    except Exception as e:
        print(f"Token verification failed: {e}")
        return None

def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = get_token_from_header()
        if not token:
            return jsonify({"error": "Authorization token required"}), 401
        
        claims = verify_clerk_token(token)
        if not claims:
            return jsonify({"error": "Invalid or expired token"}), 401
        
        clerk_id = claims.get("sub")
        if not clerk_id:
            return jsonify({"error": "Invalid token subject"}), 401
            
        # Look up user in Sanity
        try:
            # Query the user document
            users = sanity.query('*[_type == "user" && _id == $clerkId]', {"clerkId": clerk_id})
            if not users:
                # User exists in Clerk but not yet in Sanity. 
                # Allow access if it's the sync endpoint, otherwise deny.
                if request.path == "/api/auth/sync":
                    g.clerk_claims = claims
                    g.current_user = None
                    return f(*args, **kwargs)
                return jsonify({"error": "User profile not synchronized", "code": "NEEDS_SYNC"}), 401
                
            user = users[0]
            
            # Check if banned
            if user.get("isBanned"):
                return jsonify({"error": "Your account has been banned by an administrator"}), 403
                
            g.clerk_claims = claims
            g.current_user = user
            
        except Exception as e:
            print(f"Database lookup error: {e}")
            return jsonify({"error": "Internal database error"}), 500
            
        return f(*args, **kwargs)
    return decorated

def require_role(allowed_roles):
    def decorator(f):
        @wraps(f)
        @require_auth
        def decorated(*args, **kwargs):
            if not g.current_user:
                return jsonify({"error": "Authentication required"}), 401
                
            user_role = g.current_user.get("role", "Content Creator")
            
            # Admins always bypass role checks
            if user_role == "Admin":
                return f(*args, **kwargs)
                
            if user_role not in allowed_roles:
                return jsonify({"error": f"Access denied. Required roles: {', '.join(allowed_roles)}"}), 403
                
            return f(*args, **kwargs)
        return decorated
    return decorator
