# Use the official Node.js image with a specific version as the base image
# FROM node:20

# # Set the working directory in the container
# WORKDIR /usr/src/app

# # Copy package.json and package-lock.json to the working directory
# COPY package*.json ./

# # # Clean the npm cache to avoid caching issues
# # RUN npm cache clean --force

# # Install dependencies using npm ci and handle legacy peer dependencies
# RUN npm install --legacy-peer-deps

# # Copy the remaining application files to the working directory
# COPY . .

# # Specify the port number the container should expose
# EXPOSE 8022

# # Define the command to start the application
# CMD ["node", "server.js"]

# ---------------------------------------
# ---------------------------------------
# ---------------------------------------


# multi-stage, production Node.js image
# assume your app's entrypoint is server.js (you said server.js exists)
FROM node:20-alpine AS build
WORKDIR /usr/src/app

# Copy package files and install dependencies (use lockfile)
COPY package*.json ./

# # Clean the npm cache to avoid caching issues
# RUN npm cache clean --force

# Install dependencies using npm ci and handle legacy peer dependencies
RUN npm install --legacy-peer-deps

# Copy app sources
COPY . .

# Remove dev deps if any and create runtime image
FROM node:20-alpine AS runtime
WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install --legacy-peer-deps

COPY . .
# Create non-root user
# RUN addgroup -S appgroup && adduser -S appuser -G appgroup
# # Copy only what's needed
# COPY --from=build /app ./
# # Ensure node_modules owned by non-root user
# RUN chown -R appuser:appgroup /app

# USER appuser

# ENV NODE_ENV=production
# ENV PORT=3000

EXPOSE 8022

# HEALTHCHECK --interval=20s --timeout=3s --retries=3 \
#   CMD wget -qO- --timeout=2 http://127.0.0.1:3000/health || exit 1

# default command; ensure server.js reads env vars
CMD ["node", "server.js"]


# ---------------------------------------------
# ---------------------------------------------
# ---------------------------------------------
# ---------------------------------------------
# ---------------------------------------------
# FROM node:20-alpine AS build
# WORKDIR /usr/src/app
# COPY package*.json ./
# RUN npm install --legacy-peer-deps
# COPY . .

# FROM node:20-alpine AS runtime
# WORKDIR /usr/src/app

# COPY package*.json ./

# RUN npm install --legacy-peer-deps

# COPY . .

# EXPOSE 8022

# CMD ["node", "server.js"]