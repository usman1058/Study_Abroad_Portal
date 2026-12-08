export function uploadWithProgress(endpoint: string, payload: object, onProgress: (fraction: number) => void) {
  return new Promise<{ ok: boolean; error?: string; uploadedId?: string }>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", endpoint);
    request.setRequestHeader("Content-Type", "application/json");
    request.responseType = "json";
    request.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total) onProgress(event.loaded / event.total);
    };
    request.upload.onload = () => onProgress(1);
    request.onload = () => resolve({
      ok: request.status >= 200 && request.status < 300,
      error: typeof request.response?.error === "string" ? request.response.error : undefined,
      uploadedId: typeof request.response?.data?.id === "string" ? request.response.data.id : undefined,
    });
    request.onerror = () => reject(new Error("The connection was interrupted. Try uploading again."));
    request.onabort = () => reject(new Error("The upload was interrupted."));
    request.send(JSON.stringify(payload));
  });
}
