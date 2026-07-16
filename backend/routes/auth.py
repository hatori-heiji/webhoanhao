from flask import Blueprint, jsonify, request, g
from datetime import datetime
from backend import config
from backend.middleware import require_auth
from backend.sanity_client import SanityClient

auth_bp = Blueprint("auth", __name__)
sanity = SanityClient()

@auth_bp.route("/config", methods=["GET"])
def get_auth_config():
    """Exposes Clerk publishable key to the frontend"""
    return jsonify({
        "publishableKey": config.CLERK_PUBLISHABLE_KEY
    })

@auth_bp.route("/sync", methods=["POST"])
@require_auth
def sync_user():
    """Syncs the Clerk user profile with the Sanity user document"""
    clerk_id = g.clerk_claims.get("sub")
    
    # If the user document already exists, return it
    if g.current_user:
        return jsonify(g.current_user)
        
    # Get request body data
    data = request.json or {}
    username = data.get("username")
    display_name = data.get("displayName")
    avatar = data.get("avatar")
    
    # If username is not provided, fall back to email or Clerk ID
    if not username:
        email = g.clerk_claims.get("email") or ""
        if email:
            username = email.split("@")[0]
        else:
            username = clerk_id
            
    if not display_name:
        display_name = username
        
    try:
        # Determine the user's role: First user is Admin, others are Content Creator
        user_count = sanity.query('count(*[_type == "user"])')
        role = "Admin" if user_count == 0 else "Content Creator"
        
        # Create user document
        new_user = {
            "_id": clerk_id,
            "_type": "user",
            "username": username,
            "displayName": display_name,
            "avatar": avatar or f"https://api.dicebear.com/7.x/bottts/svg?seed={username}",
            "role": role,
            "createdAt": datetime.utcnow().isoformat() + "Z",
            "isBanned": False
        }
        
        mutations = [{"create": new_user}]
        sanity.mutate(mutations)
        
        return jsonify(new_user), 201
        
    except Exception as e:
        print(f"Error syncing user to Sanity: {e}")
        return jsonify({"error": f"Failed to sync user: {str(e)}"}), 500
