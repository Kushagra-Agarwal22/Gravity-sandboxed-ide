FROM node:20-alpine

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++ openssl libc6-compat


# Copy package configurations
COPY package*.json ./

# Install packages
RUN npm install

# Copy source code
COPY . .

# Generate Prisma Client
RUN npx prisma generate

EXPOSE 4000

# Run local development with ts-node-dev
CMD ["npm", "run", "dev"]
