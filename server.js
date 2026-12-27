const Koa = require("koa");
const { resolve } = require("path");
const staticServer = require("koa-static");
const koaBody = require("koa-body");
const cors = require("koa2-cors");
const logger = require("koa-logger");

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

function createApp() {
  const app = new Koa();
  const htmlByToken = new Map();

  app.use(staticServer(resolve(__dirname, "./static")));
  app.use(koaBody());
  app.use(logger());

  // The render token isolates one editor preview from every other client.
  app.use(
    cors({
      origin: function(ctx) {
        return ctx.url.indexOf("/dooring") > -1 ? "*" : "";
      },
      exposeHeaders: ["WWW-Authenticate", "Server-Authorization", "x-test-code"],
      maxAge: 5,
      credentials: false,
      allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowHeaders: [
        "Content-Type",
        "Authorization",
        "Accept",
        "x-requested-with",
        "Content-Encoding",
        "x-dooring-render-token"
      ]
    })
  );

  app.use(async ctx => {
    if (ctx.path === "/dooring/render") {
      const token = ctx.get("x-dooring-render-token");
      if (!TOKEN_PATTERN.test(token)) {
        ctx.status = 400;
        ctx.body = "A valid x-dooring-render-token is required";
        return;
      }

      htmlByToken.set(token, typeof ctx.request.body === "string" ? ctx.request.body : "");
      ctx.body = "success";
      return;
    }

    if (ctx.path === "/html") {
      const token = ctx.query.token;
      if (!TOKEN_PATTERN.test(token) || !htmlByToken.has(token)) {
        ctx.status = 404;
        ctx.body = "Preview not found";
        return;
      }

      ctx.type = "html";
      ctx.body = htmlByToken.get(token);
    }
  });

  return app;
}

if (require.main === module) {
  createApp().listen(3000);
}

module.exports = { createApp, TOKEN_PATTERN };
