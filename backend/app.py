from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
import os

# Import blueprints
from backend.routes.auth import auth_bp
from backend.routes.users import users_bp
from backend.routes.stories import stories_bp
from backend.routes.chapters import chapters_bp
from backend.routes.images import images_bp
from backend.routes.videos import videos_bp
from backend.routes.admin import admin_bp

app = Flask(__name__)
# Enable CORS for all routes (important for dynamic cross-port API calls)
CORS(app)

# Register blueprints
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(users_bp, url_prefix="/api/users")
app.register_blueprint(stories_bp, url_prefix="/api/stories")
app.register_blueprint(chapters_bp, url_prefix="/api/chapters")
app.register_blueprint(images_bp, url_prefix="/api/images")
app.register_blueprint(videos_bp, url_prefix="/api/videos")
app.register_blueprint(admin_bp, url_prefix="/api/admin")

# Locate static frontend directory
frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))

@app.route("/", defaults={"path": "index.html"})
@app.route("/<path:path>")
def serve_frontend(path):
    # Deny direct asset traversal inside API routing
    if path.startswith("api"):
        return jsonify({"error": "API route not found"}), 404
        
    file_path = os.path.join(frontend_dir, path)
    
    # If the file does not exist, check if it's a sub-directory file
    # or fallback to index.html to protect route navigation
    if not os.path.exists(file_path) or os.path.isdir(file_path):
        return send_from_directory(frontend_dir, "index.html")
        
    return send_from_directory(frontend_dir, path)

if __name__ == "__main__":
    # Start local development server
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
