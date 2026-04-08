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


FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

EXPOSE 17911
CMD ["npm", "run", "start-lx"]
