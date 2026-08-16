export default {
  async fetch(request) {
    return Response.json({
      ok: true,
      name: "pg-lockroom",
      path: new URL(request.url).pathname,
    });
  },
};
