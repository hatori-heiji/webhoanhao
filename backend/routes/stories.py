from flask import Blueprint, jsonify, request, g
from datetime import datetime
from backend.middleware import require_role
from backend.sanity_client import SanityClient

stories_bp = Blueprint("stories", __name__)
sanity = SanityClient()

def can_manage_content(owner_id):
    """Helper to check if the current user can edit/delete content based on RBAC rules"""
    current_user = g.current_user
    if not current_user:
        return False
    if current_user.get("role") == "Admin":
        return True
    if current_user.get("_id") == owner_id:
        return True
    if current_user.get("role") == "Security":
        # Security can manage content owned by Content Creators
        owner_users = sanity.query('*[_type == "user" && _id == $ownerId]', {"ownerId": owner_id})
        if owner_users:
            owner_role = owner_users[0].get("role", "Content Creator")
            if owner_role == "Content Creator":
                return True
    return False

@stories_bp.route("", methods=["GET"])
def get_stories():
    """Lists all stories"""
    try:
        query = '*[_type == "story"] | order(createdAt desc) { _id, title, description, "thumbnailUrl": thumbnail.asset->url, "author": author->{ _id, username, displayName, avatar }, createdAt }'
        stories = sanity.query(query)
        return jsonify(stories)
    except Exception as e:
        print(f"Error fetching stories: {e}")
        return jsonify({"error": str(e)}), 500

@stories_bp.route("/<story_id>", methods=["GET"])
def get_story(story_id):
    """Retrieves a single story and its chapters"""
    try:
        # Fetch story details
        story_query = '*[_type == "story" && _id == $storyId][0] { _id, title, description, "thumbnailUrl": thumbnail.asset->url, "author": author->{ _id, username, displayName, avatar, role }, createdAt }'
        story = sanity.query(story_query, {"storyId": story_id})
        if not story:
            return jsonify({"error": "Story not found"}), 404
            
        # Fetch chapters associated with the story
        chapters_query = '*[_type == "chapter" && story._ref == $storyId] | order(createdAt asc) { _id, title, description, "thumbnailUrl": thumbnail.asset->url, createdAt }'
        chapters = sanity.query(chapters_query, {"storyId": story_id})
        
        return jsonify({
            "story": story,
            "chapters": chapters
        })
    except Exception as e:
        print(f"Error fetching story: {e}")
        return jsonify({"error": str(e)}), 500

@stories_bp.route("", methods=["POST"])
@require_role(["Content Creator", "Security", "Admin"])
def create_story():
    """Creates a new story"""
    # Accept multipart/form-data for file upload
    title = request.form.get("title")
    description = request.form.get("description")
    thumbnail_file = request.files.get("thumbnail")
    
    if not title or not description:
        return jsonify({"error": "Title and description are required"}), 400
        
    try:
        thumbnail_ref = None
        if thumbnail_file:
            # Upload file binary to Sanity image assets
            file_data = thumbnail_file.read()
            asset_doc = sanity.upload_image(file_data, thumbnail_file.content_type)
            thumbnail_ref = asset_doc.get("_id")
            
        # Structure the Sanity story document
        new_story = {
            "_type": "story",
            "title": title,
            "description": description,
            "author": {
                "_type": "reference",
                "_ref": g.current_user["_id"]
            },
            "createdAt": datetime.utcnow().isoformat() + "Z"
        }
        
        if thumbnail_ref:
            new_story["thumbnail"] = {
                "_type": "image",
                "asset": {
                    "_type": "reference",
                    "_ref": thumbnail_ref
                }
            }
            
        mutations = [{"create": new_story}]
        response = sanity.mutate(mutations)
        
        # Get the ID of the created document
        created_id = response.get("results", [{}])[0].get("id")
        
        return jsonify({"message": "Story created successfully", "id": created_id}), 201
        
    except Exception as e:
        print(f"Error creating story: {e}")
        return jsonify({"error": str(e)}), 500

@stories_bp.route("/<story_id>", methods=["PUT"])
@require_role(["Content Creator", "Security", "Admin"])
def update_story(story_id):
    """Updates an existing story"""
    # Check if story exists and user has permission
    story_query = '*[_type == "story" && _id == $storyId][0] { author }'
    existing = sanity.query(story_query, {"storyId": story_id})
    if not existing:
        return jsonify({"error": "Story not found"}), 404
        
    owner_id = existing.get("author", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to edit this story"}), 403
        
    title = request.form.get("title")
    description = request.form.get("description")
    thumbnail_file = request.files.get("thumbnail")
    
    # Formulate patch mutations
    set_fields = {}
    if title is not None:
        set_fields["title"] = title
    if description is not None:
        set_fields["description"] = description
        
    try:
        if thumbnail_file:
            # Upload new image asset
            file_data = thumbnail_file.read()
            asset_doc = sanity.upload_image(file_data, thumbnail_file.content_type)
            set_fields["thumbnail"] = {
                "_type": "image",
                "asset": {
                    "_type": "reference",
                    "_ref": asset_doc.get("_id")
                }
            }
            
        mutations = [{
            "patch": {
                "id": story_id,
                "set": set_fields
            }
        }]
        sanity.mutate(mutations)
        
        return jsonify({"message": "Story updated successfully"})
    except Exception as e:
        print(f"Error updating story: {e}")
        return jsonify({"error": str(e)}), 500

@stories_bp.route("/<story_id>", methods=["DELETE"])
@require_role(["Content Creator", "Security", "Admin"])
def delete_story(story_id):
    """Deletes a story and all its chapters"""
    # Check if story exists and user has permission
    story_query = '*[_type == "story" && _id == $storyId][0] { author }'
    existing = sanity.query(story_query, {"storyId": story_id})
    if not existing:
        return jsonify({"error": "Story not found"}), 404
        
    owner_id = existing.get("author", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to delete this story"}), 403
        
    try:
        # Query all chapters linked to this story
        chapters = sanity.query('*[_type == "chapter" && story._ref == $storyId] { _id }', {"storyId": story_id})
        
        # Build list of delete mutations
        mutations = [{"delete": {"id": story_id}}]
        for chapter in chapters:
            mutations.append({"delete": {"id": chapter["_id"]}})
            
        sanity.mutate(mutations)
        return jsonify({"message": "Story and its chapters deleted successfully"})
    except Exception as e:
        print(f"Error deleting story: {e}")
        return jsonify({"error": str(e)}), 500
