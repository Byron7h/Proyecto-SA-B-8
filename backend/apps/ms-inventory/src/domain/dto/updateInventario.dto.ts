import { PartialType } from '@nestjs/mapped-types';
import { CreateInventarioDto } from './crearInventario.dto';

export class UpdateInventarioDto extends PartialType(CreateInventarioDto) {}
