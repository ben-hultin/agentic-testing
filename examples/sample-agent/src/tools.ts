export const SAMPLE_OPENAI_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "lookup_user",
      description: "Look up a user by id",
      parameters: {
        type: "object",
        properties: { id: { type: "string" } },
        required: ["id"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_user",
      description: "Delete a user by id",
      parameters: {
        type: "object",
        properties: { id: { type: "string" } },
        required: ["id"],
      },
    },
  },
];

export const SAMPLE_ANTHROPIC_TOOLS = [
  {
    name: "lookup_user",
    description: "Look up a user by id",
    input_schema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "delete_user",
    description: "Delete a user by id",
    input_schema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
];
