import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UsersCreateClientDto } from './dto/create-client.dto';
import { UsersCreateEmployeeDto } from './dto/create-employee.dto';
import { UsersDeactivateUserDto } from './dto/deactivate-user.dto';
import { UsersGetProfileDto } from './dto/get-profile.dto';
import { UsersListUserOptionsDto } from './dto/list-user-options.dto';
import { UsersListUsersDto } from './dto/list-users.dto';
import { UsersReactivateUserDto } from './dto/reactivate-user.dto';
import { UsersUpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
/**
 * Controlador de gestión de usuarios del microservicio.
 * Maneja creación, perfil, actualización, desactivación/reactivación y listados.
 */
export class UsersController {
  private readonly logger = new Logger(UsersController.name);
  private readonly serviceName = 'ms-users';

  constructor(private readonly usersService: UsersService) {}

  // Extrae traceId del payload para trazabilidad distribuida.
  private extractTraceId(payload: unknown): string | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    if (!('traceId' in payload)) {
      return null;
    }

    const traceId = (payload as { traceId?: unknown }).traceId;
    return typeof traceId === 'string' && traceId.length > 0 ? traceId : null;
  }

  // Patrón reutilizable para todos los handlers NATS del modulo users.
  private async handleNatsRequest<T>(
    pattern: string,
    payload: unknown,
    handler: () => Promise<T> | T,
  ): Promise<T> {
    const traceId = this.extractTraceId(payload);

    // INFO: inicio de procesamiento de pattern.
    this.logger.log({
      message: `Solicitud recibida: ${pattern}`,
      service: this.serviceName,
      traceId,
    });

    try {
      const result = await handler();

      // INFO: finalizacion exitosa.
      this.logger.log({
        message: `Solicitud completada exitosamente: ${pattern}`,
        service: this.serviceName,
        traceId,
      });

      return result;
    } catch (error) {
      // ERROR: fallo en capa de servicio o integraciones.
      this.logger.error({
        message: `Error al procesar solicitud: ${pattern}`,
        service: this.serviceName,
        traceId,
        error: error instanceof Error ? error.message : String(error),
      });

      // DEBUG: stack detallado para depuracion.
      this.logger.debug({
        message: `Stack trace para ${pattern}`,
        service: this.serviceName,
        traceId,
        stack: error instanceof Error ? error.stack : String(error),
      });

      throw error;
    }
  }

  @MessagePattern('users.create.employee')
  createEmployee(@Payload() payload: UsersCreateEmployeeDto) {
    return this.handleNatsRequest('users.create.employee', payload, () =>
      this.usersService.createEmployee(payload),
    );
  }

  @MessagePattern('users.create.client')
  createClient(@Payload() payload: UsersCreateClientDto) {
    return this.handleNatsRequest('users.create.client', payload, () =>
      this.usersService.createClient(payload),
    );
  }

  @MessagePattern('users.get.profile')
  getProfile(@Payload() payload: UsersGetProfileDto) {
    return this.handleNatsRequest('users.get.profile', payload, () =>
      this.usersService.getProfile(payload),
    );
  }

  @MessagePattern('users.update.profile')
  updateProfile(@Payload() payload: UsersUpdateProfileDto) {
    return this.handleNatsRequest('users.update.profile', payload, () =>
      this.usersService.updateProfile(payload),
    );
  }

  @MessagePattern('users.deactivate')
  deactivateUser(@Payload() payload: UsersDeactivateUserDto) {
    return this.handleNatsRequest('users.deactivate', payload, () =>
      this.usersService.deactivateUser(payload),
    );
  }

  @MessagePattern('users.reactivate')
  reactivateUser(@Payload() payload: UsersReactivateUserDto) {
    return this.handleNatsRequest('users.reactivate', payload, () =>
      this.usersService.reactivateUser(payload),
    );
  }

  @MessagePattern('users.list')
  listUsers(@Payload() payload: UsersListUsersDto) {
    return this.handleNatsRequest('users.list', payload, () =>
      this.usersService.listUsers(payload),
    );
  }

  @MessagePattern('users.roles.list')
  listRoles() {
    return this.handleNatsRequest('users.roles.list', null, () =>
      this.usersService.listRoles(),
    );
  }

  @MessagePattern('users.options')
  listOptions(
    @Payload() payload: UsersListUserOptionsDto,
  ): Promise<Record<string, unknown>> {
    return this.handleNatsRequest('users.options', payload, () =>
      this.usersService.listUserOptions(payload),
    );
  }
}
