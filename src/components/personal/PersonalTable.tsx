'use client';

import React from 'react';
import Image from 'next/image';
import { AtSign, Lock, Pencil, Phone } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { PersonalInfoItem } from '@/types';

interface PersonalTableProps {
  empleados: PersonalInfoItem[];
  selectedEmpleadoId?: string;
  onSelectEmpleado: (emp: PersonalInfoItem) => void;
  canManage?: boolean;
  onEditEmpleado?: (emp: PersonalInfoItem) => void;
}

export function PersonalTable({
  empleados,
  selectedEmpleadoId,
  onSelectEmpleado,
  canManage = false,
  onEditEmpleado,
}: PersonalTableProps) {
  const columnCount = canManage ? 8 : 7;

  return (
    <Card className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm py-0 gap-0 ring-0">
      <div className="overflow-x-auto">
        <Table className="text-left text-xs text-card-foreground">
          <TableHeader className="bg-muted/50 text-muted-foreground font-semibold uppercase text-[10px] tracking-wider border-b border-border">
            <TableRow className="hover:bg-transparent border-border">
              <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Personal</TableHead>
              <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Usuario</TableHead>
              <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">DNI</TableHead>
              <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Cargo</TableHead>
              <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Turno</TableHead>
              <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Horario</TableHead>
              <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Teléfono</TableHead>
              {canManage && (
                <TableHead className="h-auto py-3.5 px-3 text-right text-muted-foreground">
                  Acción
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {empleados.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columnCount}
                  className="py-8 px-4 text-center text-muted-foreground"
                >
                  No se encontró personal con los filtros aplicados.
                </TableCell>
              </TableRow>
            ) : (
              empleados.map((emp) => {
                const isSelected = selectedEmpleadoId === emp.id;

                return (
                  <TableRow
                    key={emp.id}
                    onClick={() => onSelectEmpleado(emp)}
                    data-state={isSelected ? 'selected' : undefined}
                    className={`cursor-pointer transition-colors border-border ${
                      isSelected
                        ? 'bg-primary/10 hover:bg-primary/15 border-l-2 border-l-primary'
                        : 'hover:bg-muted/50'
                    } ${!emp.activo ? 'opacity-65' : ''}`}
                  >
                    {/* Personal with Avatar, Name and Inactive Badge */}
                    <TableCell className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-8 h-8 rounded-full overflow-hidden bg-muted shrink-0 border border-border">
                          <Image
                            src={emp.avatarUrl.replace(/([?&])w=\d+/, '$1w=120')}
                            alt={emp.nombreCompleto}
                            width={32}
                            height={32}
                            sizes="32px"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground truncate">
                            {emp.nombreCompleto}
                          </div>
                          {!emp.activo && (
                            <Badge
                              variant="outline"
                              className="mt-0.5 px-1.5 py-0 text-[10px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
                            >
                              Inactivo
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Usuario / Acceso */}
                    <TableCell className="py-3 px-4">
                      {emp.username ? (
                        <Badge
                          variant="outline"
                          className="px-2 py-0.5 text-[11px] font-mono font-medium bg-muted/60 text-foreground border-border gap-1"
                        >
                          <AtSign className="w-3 h-3 text-muted-foreground" />
                          <span>{emp.username}</span>
                        </Badge>
                      ) : emp.tieneAcceso ? (
                        <Badge
                          variant="outline"
                          className="px-2 py-0.5 text-[11px] font-medium bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25"
                        >
                          Acceso por correo
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="px-2 py-0.5 text-[11px] font-medium bg-muted/40 text-muted-foreground border-border gap-1"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Sin acceso</span>
                        </Badge>
                      )}
                    </TableCell>

                    {/* DNI */}
                    <TableCell className="py-3 px-4 font-mono text-foreground/80">
                      {emp.dni}
                    </TableCell>

                    {/* Cargo */}
                    <TableCell className="py-3 px-4">
                      <Badge
                        variant="outline"
                        className={`px-2.5 py-0.5 text-[11px] font-semibold ${
                          emp.cargo === 'Encargada'
                            ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25'
                            : emp.cargo === 'Recepcionista'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                            : 'bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/25'
                        }`}
                      >
                        {emp.cargo}
                      </Badge>
                    </TableCell>

                    {/* Turno */}
                    <TableCell className="py-3 px-4 text-foreground/80 font-medium">
                      {emp.turno}
                    </TableCell>

                    {/* Horario */}
                    <TableCell className="py-3 px-4 font-mono text-muted-foreground">
                      {emp.horarioProgramado}
                    </TableCell>

                    {/* Teléfono */}
                    <TableCell className="py-3 px-4 font-mono text-foreground/80">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-muted-foreground" />
                        <span>{emp.telefono}</span>
                      </div>
                    </TableCell>

                    {/* Quick Edit */}
                    {canManage && (
                      <TableCell className="py-3 px-3 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Editar a ${emp.nombreCompleto}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectEmpleado(emp);
                            onEditEmpleado?.(emp);
                          }}
                          className="text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
