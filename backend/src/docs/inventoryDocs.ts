// Swagger docs for /api/inventory.
// Roles: Admin, Doctor, Nurse and Pharmacist can read. Read only.

export const inventorySchemas = {
  InventoryItem: {
    type: 'object',
    properties: {
      itemId: { type: 'integer', example: 2 },
      itemName: { type: 'string', example: 'Paracetamol 500 mg' },
      category: { type: 'string', enum: ['Medicine', 'Equipment', 'Supply'], example: 'Medicine' },
      quantity: { type: 'integer', example: 500 },
      expiryDate: { type: 'string', format: 'date', nullable: true, example: '2027-12-09' },
    },
  },
}

export const inventoryPaths = {
  '/inventory': {
    get: {
      tags: ['Inventory'],
      summary: 'List inventory items (category, search, sort, pages)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        {
          name: 'category',
          in: 'query',
          schema: { type: 'string', enum: ['Medicine', 'Equipment', 'Supply'] },
        },
        { name: 'search', in: 'query', description: 'Part of the item name.', schema: { type: 'string' } },
        {
          name: 'sort',
          in: 'query',
          schema: { type: 'string', enum: ['itemId', 'itemName', 'quantity', 'expiryDate'], default: 'itemId' },
        },
        { $ref: '#/components/parameters/Order' },
      ],
      responses: {
        200: {
          description: 'One page of items.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/InventoryItem' } },
                  pagination: { $ref: '#/components/schemas/Pagination' },
                },
              },
            },
          },
        },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  '/inventory/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Inventory'],
      summary: 'Get one inventory item',
      responses: {
        200: {
          description: 'The item.',
          content: {
            'application/json': {
              schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/InventoryItem' } } },
            },
          },
        },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
}
