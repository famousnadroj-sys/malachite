-- Allow common iPhone/Android photo, video and voice-note MIME types in private group media.
update storage.buckets
set allowed_mime_types = array[
 'image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif',
 'video/mp4','video/webm','video/quicktime','video/3gpp',
 'audio/webm','audio/ogg','audio/mpeg','audio/mp4','audio/aac','audio/wav',
 'application/pdf','application/msword',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
 'text/plain','text/csv'
]
where id='group-chat-media' and public=false and file_size_limit=20971520;