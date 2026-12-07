# Start from the official slim Python 3.11 image to keep the container small.
FROM python:3.11-slim

# Prevent Python from writing .pyc files, flush logs immediately, and default port to 7860 for Hugging Face Spaces.
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=7860

# Create a non-root user with UID 1000 as required by Hugging Face Docker Spaces.
RUN useradd -m -u 1000 user

# Switch to the non-root user so pip and the running app do not execute as root.
USER user

# Set HOME for model caches (~/.cache/torch) and add user-installed binaries (uvicorn) to PATH.
ENV HOME=/home/user PATH=/home/user/.local/bin:$PATH

# Set the working directory inside the non-root user's home folder.
WORKDIR /home/user/app

# Copy only the dependency list first (owned by user) so Docker caches the pip layer.
COPY --chown=user requirements.txt .

# Install Python packages into the user's home directory without keeping pip's download cache.
RUN pip install --no-cache-dir -r requirements.txt

# Copy the FastAPI application package into /home/user/app/app with user ownership.
COPY --chown=user app ./app

# Document the default Hugging Face Space port (can be overridden at runtime with PORT).
EXPOSE 7860

# Start uvicorn on PORT (7860 by default for Hugging Face, or e.g. 8000 locally via -e PORT=8000).
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
