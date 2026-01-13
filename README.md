# @esap/audit

Paquete compartido de auditoría para todos los microservicios de la plataforma ESAP.

## Características

- ✅ Auditoría automática de operaciones POST, PUT, PATCH, DELETE
- ✅ Escritura directa a base de datos (sin HTTP)
- ✅ Fire-and-forget: no afecta el rendimiento de las operaciones
- ✅ Manejo de errores silencioso: la auditoría nunca rompe la aplicación
- ✅ Captura automática de usuario, IP, datos antiguos y nuevos

## Instalación

```bash
npm install git+https://github.com/adriancastrosaroa/audit-interceptor.git
```

## Uso en un microservicio

### 1. Agregar al package.json del servicio

```json
{
  "dependencies": {
    "@esap/audit": "git+https://github.com/adriancastrosaroa/audit-interceptor.git"
  }
}
```

### 2. Importar en el módulo principal

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '@esap/audit';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      // ... configuración de TypeORM
    }),
    // Activar auditoría para este servicio
    AuditModule.forRoot({ schemaName: 'auth' }),
  ],
})
export class AppModule {}
```

### 3. Listo! 🎉

El interceptor se registrará automáticamente y auditará todas las operaciones.

## Configuración avanzada

### Sin interceptor automático

Si prefieres controlar manualmente dónde se audita:

```typescript
AuditModule.forFeature({ schemaName: 'auth' })
```

Luego puedes usar el servicio directamente:

```typescript
constructor(private auditService: AuditService) {}

async updateUser(id: string, data: any) {
  const oldUser = await this.findOne(id);
  const newUser = await this.save(data);
  
  await this.auditService.log({
    schemaName: 'auth',
    tableName: 'usuarios',
    recordId: id,
    action: 'U',
    oldData: oldUser,
    newData: newUser,
  });
}
```

## Schemas disponibles

- `auth` - Servicio de autenticación
- `certification` - Servicio de certificados
- `internal_disciplinary_control` - Control disciplinario
- `internal_institutional_control` - Control institucional
- `legal_management` - Gestión legal
- `academic_registration` - Registro académico
- `academic_work_plan` - Plan de trabajo académico
- `notifications` - Notificaciones
- `interoperability` - Interoperabilidad
- `travel_expenses` - Gastos de viaje

## Estructura de datos auditados

```typescript
{
  schemaName: 'auth',
  tableName: 'usuarios',
  recordId: '123',
  action: 'U', // I=Insert, U=Update, D=Delete
  userName: 'Juan Pérez',
  ipAddress: '192.168.1.1',
  oldData: { nombre: 'Juan' },
  newData: { nombre: 'Juan Pablo' }
}
```

# audit-interceptor
