from flask import Blueprint, jsonify, request, g
from datetime import datetime
from backend.middleware import require_role
from backend.routes.stories import can_manage_content
from backend.sanity_client import SanityClient

chapters_bp = Blueprint("chapters", __name__)
sanity = SanityClient()

@chapters_bp.route("/<chapter_id>", methods=["GET"])
def get_chapter(chapter_id):
    """Retrieves a single chapter's content and its story metadata"""
    try:
        query = '*[_type == "chapter" && _id == $chapterId][0] { _id, title, description, content, "thumbnailUrl": thumbnail.asset->url, "story": story->{ _id, title, author } }'
        chapter = sanity.query(query, {"chapterId": chapter_id})
        if not chapter:
            return jsonify({"error": "Chapter not found"}), 404
        return jsonify(chapter)
    except Exception as e:
        print(f"Error fetching chapter: {e}")
        return jsonify({"error": str(e)}), 500

@chapters_bp.route("/story/<story_id>", methods=["POST"])
@require_role(["Content Creator", "Security", "Admin"])
def create_chapter(story_id):
    """Creates a new chapter for a story"""
    # Verify if story exists and user has permission to manage it
    story_query = '*[_type == "story" && _id == $storyId][0] { author }'
    existing_story = sanity.query(story_query, {"storyId": story_id})
    if not existing_story:
        return jsonify({"error": "Story not found"}), 404
        
    owner_id = existing_story.get("author", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to add chapters to this story"}), 403
        
    title = request.form.get("title")
    description = request.form.get("description")
    content = request.form.get("content")
    thumbnail_file = request.files.get("thumbnail")
    
    if not title or not content:
        return jsonify({"error": "Title and content are required"}), 400
        
    try:
        thumbnail_ref = None
        if thumbnail_file:
            # Upload file binary
            file_data = thumbnail_file.read()
            asset_doc = sanity.upload_image(file_data, thumbnail_file.content_type)
            thumbnail_ref = asset_doc.get("_id")
            
        new_chapter = {
            "_type": "chapter",
            "title": title,
            "description": description or "",
            "content": content,
            "story": {
                "_type": "reference",
                "_ref": story_id
            },
            "createdAt": datetime.utcnow().isoformat() + "Z"
        }
        
        if thumbnail_ref:
            new_chapter["thumbnail"] = {
                "_type": "image",
                "asset": {
                    "_type": "reference",
                    "_ref": thumbnail_ref
                }
            }
            
        mutations = [{"create": new_chapter}]
        response = sanity.mutate(mutations)
        created_id = response.get("results", [{}])[0].get("id")
        
        return jsonify({"message": "Chapter created successfully", "id": created_id}), 201
    except Exception as e:
        print(f"Error creating chapter: {e}")
        return jsonify({"error": str(e)}), 500

@chapters_bp.route("/<chapter_id>", methods=["PUT"])
@require_role(["Content Creator", "Security", "Admin"])
def update_chapter(chapter_id):
    """Updates an existing chapter"""
    # Load chapter and find the parent story author
    chapter_query = '*[_type == "chapter" && _id == $chapterId][0] { story->{ author } }'
    existing = sanity.query(chapter_query, {"chapterId": chapter_id})
    if not existing:
        return jsonify({"error": "Chapter not found"}), 404
        
    owner_id = existing.get("story", {}).get("author", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to edit this chapter"}), 403
        
    title = request.form.get("title")
    description = request.form.get("description")
    content = request.form.get("content")
    thumbnail_file = request.files.get("thumbnail")
    
    set_fields = {}
    if title is not None:
        set_fields["title"] = title
    if description is not None:
        set_fields["description"] = description
    if content is not None:
        set_fields["content"] = content
        
    try:
        if thumbnail_file:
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
                "id": chapter_id,
                "set": set_fields
            }
        }]
        sanity.mutate(mutations)
        return jsonify({"message": "Chapter updated successfully"})
    except Exception as e:
        print(f"Error updating chapter: {e}")
        return jsonify({"error": str(e)}), 500

@chapters_bp.route("/<chapter_id>", methods=["DELETE"])
@require_role(["Content Creator", "Security", "Admin"])
def delete_chapter(chapter_id):
    """Deletes an existing chapter"""
    # Load chapter and find the parent story author
    chapter_query = '*[_type == "chapter" && _id == $chapterId][0] { story->{ author } }'
    existing = sanity.query(chapter_query, {"chapterId": chapter_id})
    if not existing:
        return jsonify({"error": "Chapter not found"}), 404
        
    owner_id = existing.get("story", {}).get("author", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to delete this chapter"}), 403
        
    try:
        mutations = [{"delete": {"id": chapter_id}}]
        sanity.mutate(mutations)
        return jsonify({"message": "Chapter deleted successfully"})
    except Exception as e:
        print(f"Error deleting chapter: {e}")
        return jsonify({"error": str(e)}), 500
