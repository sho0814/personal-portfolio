import { util } from "@aws-appsync/utils";

export function request(ctx) {
  const query = {
    operation: "Query",
    query: {
      expression: "#pk = :pk",
      expressionNames: { "#pk": "pk" },
      expressionValues: util.dynamodb.toMapValues({ ":pk": "GUESTBOOK" }),
    },
    limit: 10,
    scanIndexForward: false,
    consistentRead: true,
  };

  if (ctx.args.nextToken != null) {
    query.nextToken = ctx.args.nextToken;
  }
  return query;
}

export function response(ctx) {
  if (ctx.error) {
    util.error("Could not load guestbook entries.", "GuestbookReadError");
  }
  return {
    items: ctx.result.items,
    nextToken: ctx.result.nextToken ?? null,
  };
}
