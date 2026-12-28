import { Router, type Request } from 'express';
import {
  createVariable,
  deleteVariable,
  listVariables,
  updateVariable,
  type VariableOwner,
  type VariableRef,
} from '../gitlab/variables.js';
import { clientOf } from '../middleware/requireSession.js';
import { idParamsSchema } from '../schemas/common.schema.js';
import {
  createVariableSchema,
  updateVariableSchema,
  variableParamsSchema,
  variableScopeSchema,
} from '../schemas/variable.schema.js';

/** Groups and projects expose the same variable API, so they share one router. */
export function variablesRoutes(owner: VariableOwner): Router {
  const router = Router({ mergeParams: true });

  const ownerIdOf = (req: Request) => idParamsSchema.parse(req.params).id;
  const refOf = (req: Request): VariableRef => ({
    owner,
    ownerId: ownerIdOf(req),
    key: variableParamsSchema.parse(req.params).key,
    scope: variableScopeSchema.parse(req.query).scope,
  });

  router.get('/', async (req, res) => {
    res.json(await listVariables(clientOf(res), owner, ownerIdOf(req)));
  });

  router.post('/', async (req, res) => {
    const input = createVariableSchema.parse(req.body);
    res.status(201).json(await createVariable(clientOf(res), owner, ownerIdOf(req), input));
  });

  router.put('/:key', async (req, res) => {
    const input = updateVariableSchema.parse(req.body);
    res.json(await updateVariable(clientOf(res), refOf(req), input));
  });

  router.delete('/:key', async (req, res) => {
    await deleteVariable(clientOf(res), refOf(req));
    res.status(204).end();
  });

  return router;
}
