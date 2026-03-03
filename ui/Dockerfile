FROM node:20-alpine

WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy application source code
COPY . .

# Expose Vite's default port
EXPOSE 5173

# Start the application
CMD ["npm", "run", "dev"]
