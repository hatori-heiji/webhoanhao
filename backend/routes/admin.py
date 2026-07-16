from flask import Blueprint, jsonify, request, g
from backend.middleware import require_role
from backend.sanity_client import SanityClient

admin_bp = Blueprint("admin", __name__)
sanity = SanityClient()

@admin_bp.route("/users", methods=["GET"])
@require_role(["Admin"])
def get_all_users():
    """Lists all users in the system (Admin only)"""
    try:
        query = '*[_type == "user"] | order(createdAt desc) { _id, username, displayName, avatar, role, isBanned, createdAt }'
        users = sanity.query(query)
        return jsonify(users)
    except Exception as e:
        print(f"Error listing users: {e}")
        return jsonify({"error": str(e)}), 500

@admin_bp.route("/users/<user_id>/role", methods=["PUT"])
@require_role(["Admin"])
def update_user_role(user_id):
    """Changes a user's role (Admin only)"""
    # Prevent self role-modification (safety lock)
    if user_id == g.current_user["_id"]:
        return jsonify({"error": "You cannot change your own role to prevent lockout"}), 400
        
    data = request.json or {}
    new_role = data.get("role")
    
    if new_role not in ["Admin", "Security", "Content Creator"]:
        return jsonify({"error": "Invalid role specified. Supported roles: Admin, Security, Content Creator"}), 400
        
    try:
        mutations = [{
            "patch": {
                "id": user_id,
                "set": {
                    "role": new_role
                }
            }
        }]
        sanity.mutate(mutations)
        return jsonify({"message": f"User role updated to {new_role} successfully"})
    except Exception as e:
        print(f"Error setting user role: {e}")
        return jsonify({"error": str(e)}), 500

@admin_bp.route("/users/<user_id>/ban", methods=["PUT"])
@require_role(["Admin"])
def ban_user(user_id):
    """Bans a user (Admin only)"""
    if user_id == g.current_user["_id"]:
        return jsonify({"error": "You cannot ban yourself"}), 400
        
    try:
        mutations = [{
            "patch": {
                "id": user_id,
                "set": {
                    "isBanned": True
                }
            }
        }]
        sanity.mutate(mutations)
        return jsonify({"message": "User has been banned successfully"})
    except Exception as e:
        print(f"Error banning user: {e}")
        return jsonify({"error": str(e)}), 500

@admin_bp.route("/users/<user_id>/unban", methods=["PUT"])
@require_role(["Admin"])
def unban_user(user_id):
    """Unbans a user (Admin only)"""
    try:
        mutations = [{
            "patch": {
                "id": user_id,
                "set": {
                    "isBanned": False
                }
            }
        }]
        sanity.mutate(mutations)
        return jsonify({"message": "User has been unbanned successfully"})
    except Exception as e:
        print(f"Error unbanning user: {e}")
        return jsonify({"error": str(e)}), 500

@admin_bp.route("/users/<user_id>", methods=["DELETE"])
@require_role(["Admin"])
def delete_user(user_id):
    """Deletes a user account (Admin only)"""
    if user_id == g.current_user["_id"]:
        return jsonify({"error": "You cannot delete yourself"}), 400
        
    try:
        # Delete user document in Sanity
        mutations = [{"delete": {"id": user_id}}]
        sanity.mutate(mutations)
        return jsonify({"message": "User deleted successfully"})
    except Exception as e:
        print(f"Error deleting user: {e}")
        return jsonify({"error": str(e)}), 500
