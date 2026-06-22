/**
 * OpenAPI 3.0.3 spec describing the API surface that backs the Fuse Credit
 * prototype's in-memory model. The prototype itself doesn't implement these
 * endpoints — this spec is the contract a backend would expose.
 */
export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Fuse — Credit & Risk API",
    version: "0.1.0",
    description:
      "Internal API for the Fuse Credit Basket workflow. Models the data hierarchy " +
      "Basket → Customer → (Quotes + Sites). The credit algorithm runs at the quote " +
      "level (pass/fail). Quote states (To Do, Insurance Pending, Escalated, Happy, " +
      "Neutral, Unhappy) and basket-level Accept/Reject are separate concerns.",
    contact: { name: "Crown Gas & Power — Credit & Risk" },
  },
  servers: [
    { url: "/api/v1", description: "Local prototype (would proxy to live backend)" },
    { url: "https://fuse.crowngasandpower.co.uk/api/v1", description: "Production" },
  ],
  tags: [
    { name: "Baskets", description: "Credit baskets and basket-level decisions" },
    { name: "Customers", description: "Customers within a basket" },
    { name: "Quotes", description: "Quotes belonging to a customer" },
    { name: "Sites", description: "Supply points belonging to a customer" },
    { name: "System", description: "Threshold config, users, presence" },
  ],
  paths: {
    "/baskets": {
      get: {
        tags: ["Baskets"],
        summary: "List credit baskets",
        parameters: [
          {
            name: "status",
            in: "query",
            description: "Filter by basket status",
            schema: { type: "string", enum: ["todo", "completed"] },
          },
          {
            name: "owner",
            in: "query",
            description: "Filter by owner user id",
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "List of baskets",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/BasketSummary" } },
              },
            },
          },
        },
      },
    },
    "/baskets/{basketId}": {
      parameters: [{ $ref: "#/components/parameters/BasketId" }],
      get: {
        tags: ["Baskets"],
        summary: "Get a basket with full nested detail",
        responses: {
          200: {
            description: "Full basket detail",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Basket" } },
            },
          },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },
    "/baskets/{basketId}/decision": {
      parameters: [{ $ref: "#/components/parameters/BasketId" }],
      post: {
        tags: ["Baskets"],
        summary: "Accept, reject or escalate a basket (single-owner action)",
        description:
          "Once one user submits a decision the basket is locked. Subsequent " +
          "calls from other users return 409 with the existing decision.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["status"],
                properties: {
                  status: { type: "string", enum: ["accepted", "rejected", "escalated"] },
                  note: { type: "string", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Decision recorded",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/BasketDecision" } },
            },
          },
          409: {
            description: "Basket already decided",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    error: { type: "string", example: "basket_already_decided" },
                    decision: { $ref: "#/components/schemas/BasketDecision" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/baskets/{basketId}/history": {
      parameters: [{ $ref: "#/components/parameters/BasketId" }],
      get: {
        tags: ["Baskets"],
        summary: "Chronological audit trail for a basket",
        responses: {
          200: {
            description: "List of decision events",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/DecisionEvent" } },
              },
            },
          },
        },
      },
    },
    "/baskets/{basketId}/export": {
      parameters: [{ $ref: "#/components/parameters/BasketId" }],
      get: {
        tags: ["Baskets"],
        summary: "Download the basket as a multi-sheet Excel workbook",
        description:
          "Returns a .xlsx with sheets: Basket Summary, Customers, Quotes, Sites, Decision History.",
        responses: {
          200: {
            description: "Excel file",
            content: {
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
        },
      },
    },

    "/baskets/{basketId}/customers/{customerId}": {
      parameters: [
        { $ref: "#/components/parameters/BasketId" },
        { $ref: "#/components/parameters/CustomerId" },
      ],
      get: {
        tags: ["Customers"],
        summary: "Get a customer with quotes and sites",
        responses: {
          200: {
            description: "Customer detail",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Customer" } },
            },
          },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },
    "/baskets/{basketId}/customers/{customerId}/insurance": {
      parameters: [
        { $ref: "#/components/parameters/BasketId" },
        { $ref: "#/components/parameters/CustomerId" },
      ],
      put: {
        tags: ["Customers"],
        summary: "Update insurance details for a customer",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  insuranceLimit: { type: "number" },
                  insuranceType: { type: "string", enum: ["DLA", "Qcheck", "QBE", "Partial Cover", "Uninsured"] },
                  noInsuranceReason: {
                    type: "string",
                    nullable: true,
                    enum: ["MIC", "Matrix", "Offshore", "Director Approval", "Managing Agent Portfolio", "Dormant"],
                  },
                  partiallyCovered: { type: "boolean" },
                  cidReference: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Updated customer",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Customer" } },
            },
          },
        },
      },
    },
    "/baskets/{basketId}/customers/{customerId}/delegate": {
      parameters: [
        { $ref: "#/components/parameters/BasketId" },
        { $ref: "#/components/parameters/CustomerId" },
      ],
      post: {
        tags: ["Customers"],
        summary: "Delegate a customer to a named reviewer",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["assigneeUserId"],
                properties: {
                  assigneeUserId: { type: "string", description: "Target user id" },
                  note: { type: "string", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Customer updated with new assignee",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Customer" } },
            },
          },
        },
      },
    },

    "/baskets/{basketId}/customers/{customerId}/quotes/{quoteId}/state": {
      parameters: [
        { $ref: "#/components/parameters/BasketId" },
        { $ref: "#/components/parameters/CustomerId" },
        { $ref: "#/components/parameters/QuoteId" },
      ],
      put: {
        tags: ["Quotes"],
        summary: "Set the workflow state of a quote",
        description:
          "Moves a quote between To Do / Happy / Neutral / Unhappy / Insurance Pending / Escalated. " +
          "There is no per-quote 'accept' — accept/reject is only at the basket level.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["state"],
                properties: {
                  state: { $ref: "#/components/schemas/QuoteState" },
                  note: { type: "string", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Updated quote",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Quote" } },
            },
          },
        },
      },
    },

    "/baskets/{basketId}/customers/{customerId}/sites/{siteId}/sentiment": {
      parameters: [
        { $ref: "#/components/parameters/BasketId" },
        { $ref: "#/components/parameters/CustomerId" },
        { $ref: "#/components/parameters/SiteId" },
      ],
      put: {
        tags: ["Sites"],
        summary: "Update the team-set sentiment of a site",
        description:
          "Site sentiment (Happy/Neutral/Unhappy) is set by the credit team. " +
          "It is the input to the AQ × Exposure weighted sentiment roll-up.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["sentiment"],
                properties: { sentiment: { $ref: "#/components/schemas/Sentiment" } },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Updated site",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Site" } },
            },
          },
        },
      },
    },

    "/threshold": {
      get: {
        tags: ["System"],
        summary: "Get the configurable credit threshold",
        responses: {
          200: {
            description: "Current threshold config",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/ThresholdConfig" } },
            },
          },
        },
      },
      put: {
        tags: ["System"],
        summary: "Update the credit threshold",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["value"],
                properties: {
                  value: { type: "number", description: "Threshold value in GBP" },
                  percentOfCreditLimit: { type: "number", description: "Aggregate exposure threshold as % of credit limit" },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Updated config",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/ThresholdConfig" } },
            },
          },
        },
      },
    },

    "/users": {
      get: {
        tags: ["System"],
        summary: "List users (for delegation pickers, presence, etc.)",
        responses: {
          200: {
            description: "List of users",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/User" } },
              },
            },
          },
        },
      },
    },

    "/presence/working": {
      post: {
        tags: ["System"],
        summary: "Mark the current user as actively working on a customer",
        description:
          "Heartbeat-style — clients should call this every ~2s while the user " +
          "is on a customer page so other tabs see the live indicator.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["basketId", "customerId"],
                properties: {
                  basketId: { type: "string" },
                  customerId: { type: "string" },
                },
              },
            },
          },
        },
        responses: { 204: { description: "Recorded" } },
      },
      delete: {
        tags: ["System"],
        summary: "Clear the current user's working presence",
        responses: { 204: { description: "Cleared" } },
      },
    },
    "/presence": {
      get: {
        tags: ["System"],
        summary: "Get currently-working users across the system",
        responses: {
          200: {
            description: "Active presence entries",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      userId: { type: "string" },
                      basketId: { type: "string" },
                      customerId: { type: "string" },
                      lastSeenAt: { type: "string", format: "date-time" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },

  components: {
    parameters: {
      BasketId: {
        name: "basketId",
        in: "path",
        required: true,
        description: "Basket reference, e.g. BSK0000127",
        schema: { type: "string", example: "BSK0000127" },
      },
      CustomerId: {
        name: "customerId",
        in: "path",
        required: true,
        schema: { type: "string", example: "cus-hcare" },
      },
      QuoteId: {
        name: "quoteId",
        in: "path",
        required: true,
        schema: { type: "string", example: "PQ10009" },
      },
      SiteId: {
        name: "siteId",
        in: "path",
        required: true,
        schema: { type: "string", example: "site-12" },
      },
    },
    responses: {
      NotFound: {
        description: "Resource not found",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                error: { type: "string", example: "not_found" },
                resource: { type: "string", example: "basket" },
              },
            },
          },
        },
      },
    },
    schemas: {
      Sentiment: {
        type: "string",
        description: "Team-set per-site sentiment",
        enum: ["positive", "neutral", "negative"],
        "x-display-labels": { positive: "Happy", neutral: "Neutral", negative: "Unhappy" },
      },
      AlgorithmDecision: {
        type: "string",
        description: "Binary algorithm output at the quote level",
        enum: ["pass", "fail"],
      },
      QuoteState: {
        type: "string",
        description:
          "Per-quote workflow state. Pass-algo quotes default to 'reviewed' (auto-completed); " +
          "fail-algo quotes default to 'todo' until a reviewer acts. Sentiment lives on sites " +
          "and aggregates upward — it is NOT a quote state.",
        enum: ["todo", "reviewed", "insurance_pending", "escalated"],
      },
      QuoteType: { type: "string", enum: ["COT", "New Biz", "Renewal"] },

      User: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          initials: { type: "string" },
          role: { type: "string" },
        },
      },

      AlgorithmAssessment: {
        type: "object",
        properties: {
          decision: { $ref: "#/components/schemas/AlgorithmDecision" },
          confidence: { type: "number", description: "0–100" },
          rationale: { type: "string" },
          fullReasoning: { type: "string" },
          isPriorDecision: { type: "boolean" },
        },
      },

      Site: {
        type: "object",
        properties: {
          id: { type: "string" },
          meterType: { type: "string", enum: ["MPAN", "MPRN"] },
          meterRef: { type: "string", description: "MPAN (electricity) or MPRN (gas)" },
          startDate: { type: "string", format: "date" },
          address: { type: "string" },
          postcode: { type: "string" },
          aq: { type: "number", description: "Annual consumption (kWh)" },
          exposure: { type: "number", description: "GBP" },
          creditExposure: { type: "number", description: "GBP" },
          sentiment: { $ref: "#/components/schemas/Sentiment" },
          isNew: { type: "boolean", description: "Site added since last review" },
        },
      },

      Quote: {
        type: "object",
        properties: {
          id: { type: "string", example: "PQ10009" },
          type: { $ref: "#/components/schemas/QuoteType" },
          siteIds: { type: "array", items: { type: "string" } },
          csd: { type: "string", format: "date", description: "Contract start date" },
          quoteDate: { type: "string", format: "date" },
          roi: { type: "number" },
          profit: { type: "number" },
          exposure: { type: "number" },
          creditExposure: { type: "number" },
          state: { $ref: "#/components/schemas/QuoteState" },
          termMonths: { type: "integer", enum: [12, 24, 36] },
          algorithm: { $ref: "#/components/schemas/AlgorithmAssessment" },
          aqVariance: { type: "boolean" },
        },
      },

      Customer: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          companyReg: { type: "string" },
          natureOfBusiness: { type: "string" },
          registeredAddress: { type: "string" },
          creditScore: { type: "integer", description: "0–100" },
          creditLimit: { type: "number" },
          insuranceLimit: { type: "number" },
          insuranceType: {
            type: "string",
            enum: ["DLA", "Qcheck", "QBE", "Partial Cover", "Uninsured"],
          },
          insuranceExpiry: { type: "string", format: "date" },
          cidReference: { type: "string" },
          partiallyCovered: { type: "boolean" },
          preferredCustomer: { type: "boolean" },
          overdueDebt60Plus: { type: "number" },
          previousLatePayment: { type: "boolean" },
          assignedTo: { type: "string", nullable: true, description: "User id" },
          quotes: { type: "array", items: { $ref: "#/components/schemas/Quote" } },
          sites: { type: "array", items: { $ref: "#/components/schemas/Site" } },
        },
      },

      BasketDecision: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["accepted", "rejected", "escalated"] },
          by: { type: "string", description: "User id" },
          at: { type: "string", format: "date-time" },
          note: { type: "string", nullable: true },
        },
      },

      DecisionEvent: {
        type: "object",
        properties: {
          id: { type: "string" },
          timestamp: { type: "string", format: "date-time" },
          user: { type: "string", description: "User id" },
          action: { type: "string" },
          scope: { type: "string", enum: ["basket", "customer", "quote"] },
          scopeRef: { type: "string", nullable: true },
          note: { type: "string", nullable: true },
        },
      },

      BasketSummary: {
        type: "object",
        description: "Lightweight basket row for queue listings",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          dealRef: { type: "string" },
          accountManager: { type: "string" },
          leadSource: { type: "string" },
          createdDate: { type: "string", format: "date" },
          status: { type: "string", enum: ["todo", "completed"] },
          owner: { type: "string", nullable: true },
          customerCount: { type: "integer" },
          siteCount: { type: "integer" },
          quoteCount: { type: "integer" },
          totalExposure: { type: "number" },
          creditExposure: { type: "number" },
          insuredAmount: { type: "number" },
          thresholdBreaches: {
            type: "integer",
            description: "Number of quotes whose exposure exceeds the configured threshold",
          },
        },
      },

      Basket: {
        type: "object",
        description: "Full basket payload",
        allOf: [
          { $ref: "#/components/schemas/BasketSummary" },
          {
            type: "object",
            properties: {
              decision: { $ref: "#/components/schemas/BasketDecision" },
              customers: { type: "array", items: { $ref: "#/components/schemas/Customer" } },
              history: { type: "array", items: { $ref: "#/components/schemas/DecisionEvent" } },
            },
          },
        ],
      },

      ThresholdConfig: {
        type: "object",
        properties: {
          value: { type: "number", description: "Per-quote exposure threshold (GBP)" },
          percentOfCreditLimit: { type: "number" },
          log: {
            type: "array",
            items: {
              type: "object",
              properties: {
                user: { type: "string" },
                oldValue: { type: "number" },
                newValue: { type: "number" },
                timestamp: { type: "string", format: "date-time" },
              },
            },
          },
        },
      },
    },
  },
} as const;
