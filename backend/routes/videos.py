from flask import Blueprint, jsonify, request, g
from datetime import datetime
from backend.middleware import require_role
from backend.routes.stories import can_manage_content
from backend.sanity_client import SanityClient

videos_bp = Blueprint("videos", __name__)
sanity = SanityClient()

@videos_bp.route("", methods=["GET"])
def get_videos():
    """Lists all published videos"""
    try:
        query = '*[_type == "videoContent"] | order(createdAt desc) { _id, title, description, "videoUrl": videoFile.asset->url, "thumbnailUrl": thumbnail.asset->url, "owner": owner->{ _id, username, displayName, avatar }, createdAt }'
        videos = sanity.query(query)
        return jsonify(videos)
    except Exception as e:
        print(f"Error fetching videos: {e}")
        return jsonify({"error": str(e)}), 500

@videos_bp.route("", methods=["POST"])
@require_role(["Content Creator", "Security", "Admin"])
def upload_video():
    """Uploads a new video content"""
    title = request.form.get("title")
    description = request.form.get("description")
    video_file = request.files.get("video")
    thumbnail_file = request.files.get("thumbnail")
    
    if not title or not description or not video_file:
        return jsonify({"error": "Title, description, and video file are required"}), 400
        
    try:
        # 1. Upload video file binary
        video_data = video_file.read()
        video_asset = sanity.upload_file(
            video_data, 
            content_type=video_file.content_type or "video/mp4",
            filename=video_file.filename or "video.mp4"
        )
        video_ref = video_asset.get("_id")
        
        # 2. Upload thumbnail if provided
        thumbnail_ref = None
        if thumbnail_file:
            thumbnail_data = thumbnail_file.read()
            thumbnail_asset = sanity.upload_image(thumbnail_data, thumbnail_file.content_type)
            thumbnail_ref = thumbnail_asset.get("_id")
            
        # Create videoContent document in Sanity
        new_video = {
            "_type": "videoContent",
            "title": title,
            "description": description,
            "videoFile": {
                "_type": "file",
                "asset": {
                    "_type": "reference",
                    "_ref": video_ref
                }
            },
            "owner": {
                "_type": "reference",
                "_ref": g.current_user["_id"]
            },
            "createdAt": datetime.utcnow().isoformat() + "Z"
        }
        
        if thumbnail_ref:
            new_video["thumbnail"] = {
                "_type": "image",
                "asset": {
                    "_type": "reference",
                    "_ref": thumbnail_ref
                }
            }
            
        mutations = [{"create": new_video}]
        response = sanity.mutate(mutations)
        created_id = response.get("results", [{}])[0].get("id")
        
        return jsonify({"message": "Video published successfully", "id": created_id}), 201
    except Exception as e:
        print(f"Error uploading video: {e}")
        return jsonify({"error": str(e)}), 500

@videos_bp.route("/<video_id>", methods=["PUT"])
@require_role(["Content Creator", "Security", "Admin"])
def update_video(video_id):
    """Updates video metadata (title/description)"""
    video_query = '*[_type == "videoContent" && _id == $videoId][0] { owner }'
    existing = sanity.query(video_query, {"videoId": video_id})
    if not existing:
        return jsonify({"error": "Video not found"}), 404
        
    owner_id = existing.get("owner", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to edit this video"}), 403
        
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
                "id": video_id,
                "set": set_fields
            }
        }]
        sanity.mutate(mutations)
        return jsonify({"message": "Video updated successfully"})
    except Exception as e:
        print(f"Error updating video: {e}")
        return jsonify({"error": str(e)}), 500

@videos_bp.route("/<video_id>", methods=["DELETE"])
@require_role(["Content Creator", "Security", "Admin"])
def delete_video(video_id):
    """Deletes video content"""
    video_query = '*[_type == "videoContent" && _id == $videoId][0] { owner }'
    existing = sanity.query(video_query, {"videoId": video_id})
    if not existing:
        return jsonify({"error": "Video not found"}), 404
        
    owner_id = existing.get("owner", {}).get("_ref")
    if not can_manage_content(owner_id):
        return jsonify({"error": "You do not have permission to delete this video"}), 403
        
    try:
        mutations = [{"delete": {"id": video_id}}]
        sanity.mutate(mutations)
        return jsonify({"message": "Video deleted successfully"})
    except Exception as e:
        print(f"Error deleting video: {e}")
        return jsonify({"error": str(e)}), 500
