from flask import Blueprint, jsonify, request, g
from datetime import datetime
from backend.middleware import require_role
from backend.routes.stories import can_manage_content
from backend.sanity_client import SanityClient

images_bp = Blueprint("images", __name__)
sanity = SanityClient()

@images_bp.route("", methods=["GET"])
def get_images():
    """Lists all published images"""
    try:
        query = '*[_type == "imageContent"] | order(createdAt desc) { _id, title, description, "imageUrl": image.asset->url, "owner": owner->{ _id, username, displayName, avatar }, createdAt }'
        images = sanity.query(query)
        return jsonify(images)
    except Exception as e:
        print(f"Error fetching images: {e}")
        return jsonify({"error": str(e)}), 500

@images_bp.route("", methods=["POST"])
@require_role(["Content Creator", "Security", "Admin"])
def upload_image():
    """Uploads a new image content"""
    title = request.form.get("title")
    description = request.form.get("description")
    image_file = request.files.get("image")
    
    if not title or not description or not image_file:
        return jsonify({"error": "Title, description, and image file are required"}), 400
        
    try:
        # Upload raw binary image
        file_data = image_file.read()
        asset_doc = sanity.upload_image(file_data, image_file.content_type)
        image_ref = asset_doc.get("_id")
        
        # Create imageContent document in Sanity
        new_image = {
            "_type": "imageContent",
            "title": title,
            "description": description,
            "image": {
                "_type": "image",
                "asset": {
                    "_type": "reference",
                    "_ref": image_ref
                }
            },
            "owner": {
                "_type": "reference",
                "_ref": g.current_user["_id"]
            },
            "createdAt": datetime.utcnow().isoformat() + "Z"
        }
        
        mutations = [{"create": new_image}]
        response = sanity.mutate(mutations)
        created_id = response.get("results", [{}])[0].get("id")
        
        return jsonify({"message": "Image published successfully", "id": created_id}), 201
    except Exception as e:
        print(f"Error uploading image: {e}")
        return jsonify({"error": str(e)}), 500

@images_bp.route("/<image_id>", methods=["PUT"])
@require_role(["Content Creator", "Security", "Admin"])
def update_image(image_id):
    """Updates image title/description"""
    image_query = '*[_type == "imageContent" && _id == $imageId][0] { owner }'
    existing = sanity.query(image_query, {"imageId": image_id})
    if not existing:
        return jsonify({"error": "Image not found"}), 404
        
    owner_id = existing.get("owner", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to edit this image"}), 403
        
    title = request.form.get("title")
    description = request.form.get("description")
    
    set_fields = {}
    if title is not None:
        set_fields["title"] = title
    if description is not None:
        set_fields["description"] = description
        
    try:
        mutations = [{
            "patch": {
                "id": image_id,
                "set": set_fields
            }
        }]
        sanity.mutate(mutations)
        return jsonify({"message": "Image updated successfully"})
    except Exception as e:
        print(f"Error updating image: {e}")
        return jsonify({"error": str(e)}), 500

@images_bp.route("/<image_id>", methods=["DELETE"])
@require_role(["Content Creator", "Security", "Admin"])
def delete_image(image_id):
    """Deletes image content"""
    image_query = '*[_type == "imageContent" && _id == $imageId][0] { owner }'
    existing = sanity.query(image_query, {"imageId": image_id})
    if not existing:
        return jsonify({"error": "Image not found"}), 404
        
    owner_id = existing.get("owner", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to delete this image"}), 403
        
    try:
        mutations = [{"delete": {"id": image_id}}]
        sanity.mutate(mutations)
        return jsonify({"message": "Image deleted successfully"})
    except Exception as e:
        print(f"Error deleting image: {e}")
        return jsonify({"error": str(e)}), 500
