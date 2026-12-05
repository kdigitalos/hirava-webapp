export interface UploadResponse {
  success: boolean;
  fileUrl?: string;
  fileName?: string;
  filePath?: string;
  error?: string;
}

export const uploadFile = async (file: File): Promise<UploadResponse> => {
  try {
    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'text/plain'
    ];

    if (!allowedTypes.includes(file.type)) {
      return {
        success: false,
        error: 'File type not allowed. Please upload PDF, DOC, DOCX files.'
      };
    }

    // Validate file size (5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return {
        success: false,
        error: 'File size too large. Maximum size is 5MB.'
      };
    }

    // Create FormData
    const formData = new FormData();
    formData.append('file', file);

    // Upload file
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || 'Upload failed'
      };
    }

    return {
      success: true,
      fileUrl: result.fileUrl,
      fileName: result.fileName,
      filePath: result.filePath
    };

  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: 'Upload failed. Please try again.'
    };
  }
}; 