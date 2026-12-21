const express = require("express");

// Standard REST routes for a controller built by createCrudController.
function createCrudRouter(controller) {
  const router = express.Router();
  router.get("/", controller.list);
  router.post("/", controller.create);
  router.put("/:id", controller.update);
  router.delete("/:id", controller.remove);
  router.patch("/:id/toggle", controller.toggle);
  return router;
}

module.exports = { createCrudRouter };
