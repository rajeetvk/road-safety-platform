import type { ExecutionContext } from '@nestjs/common';
import { type GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import type { SessionUser } from '@road-safety/contracts';
import type { Request } from 'express';

export type AuthenticatedRequest = Request & { user?: SessionUser };

/** Gets the HTTP request behind either a REST or a GraphQL call. */
export function requestFrom(context: ExecutionContext): AuthenticatedRequest {
  if (context.getType<GqlContextType>() === 'graphql') {
    return GqlExecutionContext.create(context).getContext<{ req: AuthenticatedRequest }>().req;
  }
  return context.switchToHttp().getRequest<AuthenticatedRequest>();
}
