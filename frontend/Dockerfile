FROM node:20-alpine

WORKDIR /app

# Copy package configurations
COPY package*.json ./

# Install packages
RUN npm install

# Copy source code
COPY . .

EXPOSE 5173

# Run development Vite server with host configuration for external visibility
CMD ["npm", "run", "dev", "--", "--host"]
