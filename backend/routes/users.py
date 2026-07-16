from flask import Blueprint, jsonify, request, g
from backend.middleware import require_auth
from backend.sanity_client import SanityClient

users_bp = Blueprint("users", __name__)
sanity = SanityClient()

@users_bp.route("/me", methods=["GET"])
@require_auth
def get_me():
    """Returns the current authenticated user's profile"""
    return jsonify({
        "user": g.current_user
    })

@users_bp.route("/profile", methods=["PUT"])
@require_auth
def update_profile():
    """Allows updating user's display name and avatar"""
    clerk_id = g.current_user["_id"]
    
    display_name = None
    avatar = None
    
    if request.content_type and "multipart/form-data" in request.content_type:
        display_name = request.form.get("displayName")
        avatar_file = request.files.get("avatar")
        if avatar_file:
            try:
                file_data = avatar_file.read()
                asset_doc = sanity.upload_image(file_data, avatar_file.content_type)
                avatar = asset_doc.get("url")
            except Exception as upload_err:
                return jsonify({"error": f"Avatar upload failed: {str(upload_err)}"}), 500
    else:
        data = request.json or {}
        display_name = data.get("displayName")
        avatar = data.get("avatar")
        
    # Validation
    if display_name is not None:
        display_name = display_name.strip()
        if not display_name:
            return jsonify({"error": "Display name cannot be empty"}), 400
            
    # Prepare patch document
    patch_data = {}
    if display_name is not None:
        patch_data["displayName"] = display_name
    if avatar is not None:
        patch_data["avatar"] = avatar
        
    if not patch_data:
        return jsonify({"error": "No update fields provided"}), 400
        
    try:
        # Patch the user document in Sanity
        mutations = [{
            "patch": {
                "id": clerk_id,
                "set": patch_data
            }
        }]
        sanity.mutate(mutations)
        
        # Fetch and return the updated user document
        updated_users = sanity.query('*[_type == "user" && _id == $clerkId]', {"clerkId": clerk_id})
        if not updated_users:
            return jsonify({"error": "Failed to retrieve updated user"}), 500
            
        return jsonify(updated_users[0])
        
    except Exception as e:
        print(f"Error updating user profile: {e}")
        return jsonify({"error": f"Failed to update profile: {str(e)}"}), 500
