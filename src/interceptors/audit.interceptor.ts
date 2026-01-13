import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
  Inject,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request } from 'express';
import { AuditService } from '../services/audit.service';
import { ActionType } from '../entities/audit-log.entity';

interface RequestWithUser extends Request {
  user?: {
    id?: number;
    usuarioId?: number;
    nombre?: string;
    nombreCompleto?: string;
    email?: string;
    rol?: string;
  };
}

/**
 * Interceptor de auditoría automático
 * Registra todas las operaciones POST, PUT, PATCH, DELETE
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly auditService: AuditService,
    @Inject('AUDIT_SCHEMA_NAME') private readonly schemaName: string,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const { method, url, body, params, user } = request;

    // Solo auditar operaciones que modifican datos
    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      return next.handle();
    }

    // Excluir endpoints que no necesitan auditoría
    const cleanUrl = url.toLowerCase().split('?')[0];
    const excludedPatterns = [
      '/auth/login',
      '/auth/logout',
      '/auth/refresh',
      '/health',
      '/docs',
      '/api/docs',
    ];
    
    if (excludedPatterns.some((pattern) => cleanUrl.includes(pattern))) {
      return next.handle();
    }

    const userName = user?.nombre || user?.nombreCompleto || null;
    const { tableName, recordId } = this.extractTableAndRecordId(url, params);
    const ipAddress = this.extractIpAddress(request);
    const action = this.mapMethodToAction(method);
    const isCreation = method === 'POST';

    return next.handle().pipe(
      tap(async (response) => {
        try {
          const finalRecordId =
            recordId ||
            response?.id ||
            params?.id ||
            null;

          let oldData = null;
          let newData = response;

          // Si la respuesta incluye oldData/newData, usarlos
          if (response && typeof response === 'object') {
            if ('oldData' in response) oldData = response.oldData;
            if ('newData' in response) newData = response.newData;
            if ('datosAntes' in response) oldData = response.datosAntes;
            if ('datosDespues' in response) newData = response.datosDespues;
          }

          // En creaciones, no hay datos antiguos
          if (isCreation) {
            oldData = null;
            newData = body || response;
          }

          await this.auditService.log({
            schemaName: this.schemaName,
            tableName,
            recordId: finalRecordId,
            action,
            userName,
            ipAddress,
            oldData,
            newData,
          });
        } catch (error) {
          this.logger.warn(
            `Error registrando auditoría: ${error.message}`,
          );
        }
      }),
      catchError((error) => {
        // Registrar auditoría incluso si la operación falla
        const finalRecordId = recordId || params?.id || null;
        
        this.auditService
          .log({
            schemaName: this.schemaName,
            tableName,
            recordId: finalRecordId,
            action,
            userName,
            ipAddress,
            oldData: body,
            newData: null,
          })
          .catch(() => {
            // Silent fail
          });

        throw error;
      }),
    );
  }

  private mapMethodToAction(method: string): ActionType {
    const mapping: Record<string, ActionType> = {
      POST: ActionType.INSERT,
      PUT: ActionType.UPDATE,
      PATCH: ActionType.UPDATE,
      DELETE: ActionType.DELETE,
    };
    return mapping[method] || ActionType.INSERT;
  }

  private extractTableAndRecordId(url: string, params: any): {
    tableName: string;
    recordId: string | null;
  } {
    const parts = url.split('/').filter((p) => p && p !== 'api' && !p.startsWith('v'));
    const tableName = parts[0]?.replace(/-/g, '_') || 'unknown';
    const recordId = parts[1] || params?.id || null;

    return { tableName, recordId };
  }

  private extractIpAddress(request: RequestWithUser): string {
    const forwarded = request.headers['x-forwarded-for'];
    const realIp = request.headers['x-real-ip'];

    if (forwarded) {
      const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded;
      if (typeof ips === 'string') {
        return ips.split(',')[0].trim();
      }
    }

    if (realIp && typeof realIp === 'string') {
      return realIp;
    }

    return request.ip || request.socket?.remoteAddress || 'unknown';
  }
}

