import { Module, DynamicModule, Provider } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AuditService } from './services/audit.service';
import { AuditInterceptor } from './interceptors/audit.interceptor';
import { AuditLog } from './entities/audit-log.entity';

export interface AuditModuleOptions {
  /**
   * Nombre del schema del servicio (ej: 'auth', 'certification', etc.)
   */
  schemaName: string;

  /**
   * Si true, registra el interceptor globalmente de forma automática
   * Default: true
   */
  registerInterceptor?: boolean;
}

/**
 * Módulo de auditoría compartido
 * 
 * Uso:
 * ```typescript
 * @Module({
 *   imports: [
 *     AuditModule.forRoot({ schemaName: 'auth' })
 *   ]
 * })
 * export class AppModule {}
 * ```
 */
@Module({})
export class AuditModule {
  static forRoot(options: AuditModuleOptions): DynamicModule {
    const { schemaName, registerInterceptor = true } = options;

    const providers: Provider[] = [
      AuditService,
      {
        provide: 'AUDIT_SCHEMA_NAME',
        useValue: schemaName,
      },
      AuditInterceptor,
    ];

    // Registrar interceptor globalmente si está habilitado
    if (registerInterceptor) {
      providers.push({
        provide: APP_INTERCEPTOR,
        useClass: AuditInterceptor,
      });
    }

    return {
      module: AuditModule,
      imports: [TypeOrmModule.forFeature([AuditLog])],
      providers,
      exports: [AuditService, AuditInterceptor],
    };
  }

  /**
   * Para importar en otros módulos sin registrar el interceptor
   */
  static forFeature(options: AuditModuleOptions): DynamicModule {
    return this.forRoot({ ...options, registerInterceptor: false });
  }
}

