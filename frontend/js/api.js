// API Wrapper for communicating with the Flask backend
import { getAuthToken } from "./auth.js";

async function request(url, options = {}) {
  const token = await getAuthToken();
  
  // Set default headers
  const headers = { ...options.headers };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  // Clean up content-type for FormData uploads
  if (options.body instanceof FormData) {
    // Let the browser set the boundary header automatically
    delete headers["Content-Type"];
  } else if (options.body && typeof options.body === "object") {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }
  
  const fetchOptions = {
    ...options,
    headers
  };
  
  const response = await fetch(url, fetchOptions);
  
  if (!response.ok) {
    let errorMsg = "An error occurred";
    try {
      const errData = await response.json();
      errorMsg = errData.error || errorMsg;
    } catch (e) {
      errorMsg = response.statusText || errorMsg;
    }
    
    // Custom handling for specific errors
    if (response.status === 401) {
      console.warn("Unauthorized API access - User sync might be required");
    } else if (response.status === 403) {
      console.error("Forbidden access:", errorMsg);
    }
    
    throw new Error(errorMsg);
  }
  
  try {
    return await response.json();
  } catch (e) {
    return null;
  }
}

// User profile endpoints
export const api = {
  // Config & Auth
  getMe: () => request("/api/users/me"),
  updateProfile: (data) => request("/api/users/profile", { method: "PUT", body: data }),
  
  // Stories
  getStories: () => request("/api/stories"),
  getStory: (id) => request(`/api/stories/${id}`),
  createStory: (formData) => request("/api/stories", { method: "POST", body: formData }),
  updateStory: (id, formData) => request(`/api/stories/${id}`, { method: "PUT", body: formData }),
  deleteStory: (id) => request(`/api/stories/${id}`, { method: "DELETE" }),
  
  // Chapters
  getChapter: (id) => request(`/api/chapters/${id}`),
  createChapter: (storyId, formData) => request(`/api/chapters/story/${storyId}`, { method: "POST", body: formData }),
  updateChapter: (id, formData) => request(`/api/chapters/${id}`, { method: "PUT", body: formData }),
  deleteChapter: (id) => request(`/api/chapters/${id}`, { method: "DELETE" }),
  
  // Images
  getImages: () => request("/api/images"),
  uploadImage: (formData) => request("/api/images", { method: "POST", body: formData }),
  updateImage: (id, data) => request(`/api/images/${id}`, { method: "PUT", body: data }),
  deleteImage: (id) => request(`/api/images/${id}`, { method: "DELETE" }),
  
  // Videos
  getVideos: () => request("/api/videos"),
  uploadVideo: (formData) => request("/api/videos", { method: "POST", body: formData }),
  updateVideo: (id, data) => request(`/api/videos/${id}`, { method: "PUT", body: data }),
  deleteVideo: (id) => request(`/api/videos/${id}`, { method: "DELETE" }),
  
  // Admin Operations
  getAdminUsers: () => request("/api/admin/users"),
  updateUserRole: (id, role) => request(`/api/admin/users/${id}/role`, { method: "PUT", body: { role } }),
  banUser: (id) => request(`/api/admin/users/${id}/ban`, { method: "PUT" }),
  unbanUser: (id) => request(`/api/admin/users/${id}/unban`, { method: "PUT" }),
  deleteUser: (id) => request(`/api/admin/users/${id}`, { method: "DELETE" })
};
