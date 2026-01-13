import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';

export enum ActionType {
  INSERT = 'I',
  UPDATE = 'U',
  DELETE = 'D',
}

/**
 * Entidad de log de auditoría
 * Registra todos los cambios en el sistema
 */
@Entity('audit_log', { schema: 'audit' })
export class AuditLog {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @Column({ name: 'schema_name', type: 'text' })
  schemaName: string;

  @Column({ name: 'table_name', type: 'text' })
  tableName: string;

  @Column({ name: 'record_id', type: 'text', nullable: true })
  recordId: string | null;

  @Column({ type: 'char', length: 1 })
  action: ActionType;

  @Column({ name: 'user_name', type: 'text', nullable: true })
  userName: string | null;

  @Column({ name: 'ip_address', type: 'text', nullable: true })
  ipAddress: string | null;

  @Column({ name: 'old_data', type: 'jsonb', nullable: true })
  oldData: any | null;

  @Column({ name: 'new_data', type: 'jsonb', nullable: true })
  newData: any | null;
}

