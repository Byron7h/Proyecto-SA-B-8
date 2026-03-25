import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Inventario } from '../domain/entitites/inventario.entity';
import { TipoProducto } from '../domain/entitites/tipoProducto.entity';

@Injectable()
export class CatalogoService {
  constructor(
    @InjectRepository(Inventario)
    private readonly inventarioRepo: Repository<Inventario>,

    @InjectRepository(TipoProducto)
    private readonly tipoProductoRepo: Repository<TipoProducto>,
  ) {}

  private iconoPorDefecto(codigo?: string): string {
    const iconos: Record<string, string> = {
      TABLETA: 'pill',
      CAPSULA: 'capsule',
      JARABE: 'bottle',
      INYECTABLE: 'syringe',
      CREMA: 'cream',
      SOLUCION: 'bottle',
      GEL: 'shield',
      OTRO: 'box',
    };

    return iconos[codigo ?? 'OTRO'] ?? 'box';
  }

  async obtenerCatalogo(filters?: { tipo?: string; q?: string }) {
    const inventario = await this.inventarioRepo.find({
      relations: ['estado', 'tipo_producto_ref'],
      where: {
        estado: { estado: In(['Inventariado', 'Agotado']) },
      },
      order: {
        nombre_producto: 'ASC',
        fecha_vencimiento: 'ASC',
      },
    });

    const catalogo = inventario.map((item) => {
      const codigoTipo =
        item.tipo_producto_ref?.codigo ?? item.tipo_producto ?? 'OTRO';
      const icono =
        item.tipo_producto_ref?.icono ?? this.iconoPorDefecto(codigoTipo);
      const precioBase = Number(item.precio_base ?? 0);

      return {
        id: item.id,
        nombre_producto: item.nombre_producto,
        tipo_producto: codigoTipo,
        tipo_producto_nombre: item.tipo_producto_ref?.nombre ?? codigoTipo,
        icono,
        unidad: item.unidad,
        numero_lote: item.numero_lote,
        fecha_vencimiento: item.fecha_vencimiento,
        cantidad: item.cantidad,
        estado: item.estado?.estado,
        disponible: item.cantidad > 0 && item.estado?.estado === 'Inventariado',
        precio_base: precioBase,
      };
    });
    const tipoFiltro = filters?.tipo?.trim().toUpperCase();

    const catalogoPorTipo = catalogo.filter((item) => {
      if (!tipoFiltro || tipoFiltro === 'TODOS') {
        return true;
      }

      return item.tipo_producto === tipoFiltro;
    });

    const q = filters?.q?.trim().toLowerCase();

    return catalogoPorTipo.filter((item) => {
      if (!q) {
        return true;
      }

      return (
        item.nombre_producto.toLowerCase().includes(q) ||
        item.tipo_producto_nombre.toLowerCase().includes(q) ||
        item.numero_lote.toLowerCase().includes(q)
      );
    });
  }

  async obtenerTiposProducto() {
    const tipos = await this.tipoProductoRepo.find({
      where: { activo: true },
      order: { nombre: 'ASC' },
    });

    return tipos.map((tipo) => ({
      id: tipo.id,
      codigo: tipo.codigo,
      nombre: tipo.nombre,
      icono: tipo.icono,
    }));
  }
}
