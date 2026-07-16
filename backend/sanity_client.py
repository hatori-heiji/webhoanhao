import requests
import json
from backend import config

class SanityClient:
    def __init__(self):
        self.project_id = config.SANITY_PROJECT_ID
        self.dataset = config.SANITY_DATASET
        self.token = config.SANITY_TOKEN
        self.api_version = "v2024-06-24"
        
    def _get_headers(self, write=False):
        headers = {}
        if write or self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers
        
    def query(self, groq_query, params=None):
        url = f"https://{self.project_id}.api.sanity.io/{self.api_version}/data/query/{self.dataset}"
        headers = self._get_headers()
        
        # Prepare query parameters
        request_params = {"query": groq_query}
        if params:
            for key, val in params.items():
                # Sanity expects parameters in the form $paramName=json_serialized_value
                request_params[f"${key}"] = json.dumps(val)
                
        response = requests.get(url, headers=headers, params=request_params)
        if response.status_code != 200:
            raise Exception(f"Sanity Query Error ({response.status_code}): {response.text}")
        return response.json().get("result", [])
        
    def mutate(self, mutations):
        url = f"https://{self.project_id}.api.sanity.io/{self.api_version}/data/mutate/{self.dataset}"
        headers = self._get_headers(write=True)
        headers["Content-Type"] = "application/json"
        
        payload = {"mutations": mutations}
        response = requests.post(url, headers=headers, data=json.dumps(payload))
        if response.status_code != 200:
            raise Exception(f"Sanity Mutation Error ({response.status_code}): {response.text}")
        return response.json()
        
    def upload_image(self, image_binary, content_type="image/jpeg"):
        url = f"https://{self.project_id}.api.sanity.io/{self.api_version}/assets/images/{self.dataset}"
        headers = self._get_headers(write=True)
        headers["Content-Type"] = content_type
        
        response = requests.post(url, headers=headers, data=image_binary)
        if response.status_code != 200:
            raise Exception(f"Sanity Image Upload Error ({response.status_code}): {response.text}")
        
        data = response.json()
        if "document" in data:
            return data["document"]
        return data
        
    def upload_file(self, file_binary, content_type="video/mp4", filename="video.mp4"):
        url = f"https://{self.project_id}.api.sanity.io/{self.api_version}/assets/files/{self.dataset}"
        headers = self._get_headers(write=True)
        headers["Content-Type"] = content_type
        
        params = {"filename": filename}
        response = requests.post(url, headers=headers, params=params, data=file_binary)
        if response.status_code != 200:
            raise Exception(f"Sanity File Upload Error ({response.status_code}): {response.text}")
        
        data = response.json()
        if "document" in data:
            return data["document"]
        return data
