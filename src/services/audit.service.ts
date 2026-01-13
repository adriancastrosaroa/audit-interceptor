import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog, ActionType } from '../entities/audit-log.entity';

export interface CreateAuditLogDto {
  schemaName: string;
  tableName: string;
  recordId?: string | number | null;
  action: ActionType | 'I' | 'U' | 'D';
  userName?: string | null;
  ipAddress?: string | null;
  oldData?: any | null;
  newData?: any | null;
}

/**
 * Servicio de auditoría centralizado
 * Maneja la escritura de logs de auditoría de forma segura
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  /**
   * Registra un log de auditoría
   * Fire-and-forget: No lanza excepciones para no afectar la operación principal
   */
  async log(data: CreateAuditLogDto): Promise<void> {
    try {
      const log = this.auditRepo.create({
        schemaName: data.schemaName,
        tableName: data.tableName,
        recordId: data.recordId ? String(data.recordId) : null,
        action: data.action as ActionType,
        userName: data.userName || null,
        ipAddress: data.ipAddress || null,
        oldData: data.oldData || null,
        newData: data.newData || null,
      });

      await this.auditRepo.save(log);
      
      this.logger.debug(
        `✅ Auditoría registrada: ${data.action} en ${data.schemaName}.${data.tableName}`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Error guardando auditoría: ${error.message}`,
        error.stack,
      );
      // No lanzar error - la auditoría no debe romper la operación principal
    }
  }

  /**
   * Registra múltiples logs de forma eficiente
   */
  async logBatch(logs: CreateAuditLogDto[]): Promise<void> {
    try {
      const entities = logs.map((data) =>
        this.auditRepo.create({
          schemaName: data.schemaName,
          tableName: data.tableName,
          recordId: data.recordId ? String(data.recordId) : null,
          action: data.action as ActionType,
          userName: data.userName || null,
          ipAddress: data.ipAddress || null,
          oldData: data.oldData || null,
          newData: data.newData || null,
        }),
      );

      await this.auditRepo.save(entities);
      this.logger.debug(`✅ ${logs.length} logs de auditoría registrados`);
    } catch (error) {
      this.logger.error(
        `❌ Error guardando auditoría batch: ${error.message}`,
      );
    }
  }
}

