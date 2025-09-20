const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'RaysVeda API',
      version: '1.0.0',
      description: 'API documentation for RaysVeda backend',
    },
    servers: [
      { url: 'http://localhost:5000' }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: [
    path.join(__dirname, 'server.js'),
    path.join(__dirname, 'routes', '*.js')
  ], // Use absolute paths for Swagger comments
};

const specs = swaggerJsdoc(options);

module.exports = { swaggerUi, specs };