import { util } from "@aws-appsync/utils";

function validateText(value, field, maxLength) {
  const text = value.trim();
  if (!text.length || text.length > maxLength) {
    util.error(`${field} must be between 1 and ${maxLength} characters.`, "ValidationError");
  }
  return text;
}

export function request(ctx) {
  const input = ctx.args.input;
  const name = validateText(input.name, "name", 20);
  const message = validateText(input.message, "message", 300);
  const id = util.autoId();
  const createdAt = util.time.nowFormatted("uuuu-MM-dd'T'HH:mm:ss.SSS'Z'");

  return {
    operation: "PutItem",
    key: util.dynamodb.toMapValues({
      pk: "GUESTBOOK",
      sk: `${createdAt}#${id}`,
    }),
    attributeValues: util.dynamodb.toMapValues({ id, name, message, createdAt }),
  };
}

export function response(ctx) {
  if (ctx.error) {
    util.error("Could not save the guestbook entry.", "GuestbookWriteError");
  }
  return ctx.result;
}
