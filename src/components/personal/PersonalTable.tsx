'use client';

import React from 'react';
import Image from 'next/image';
import { Phone } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
}

export function PersonalTable({
  empleados,
  selectedEmpleadoId,
  onSelectEmpleado,
}: PersonalTableProps) {
  return (
    <Card className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm py-0 gap-0 ring-0">
      <Table className="text-left text-xs text-card-foreground">
        <TableHeader className="bg-muted/50 text-muted-foreground font-semibold uppercase text-[10px] tracking-wider border-b border-border">
          <TableRow className="hover:bg-transparent border-border">
            <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Personal</TableHead>
            <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">DNI</TableHead>
            <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Cargo</TableHead>
            <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Turno</TableHead>
            <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Horario</TableHead>
            <TableHead className="h-auto py-3.5 px-4 text-muted-foreground">Teléfono</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border">
          {empleados.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={6} className="py-8 px-4 text-center text-muted-foreground">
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
                  }`}
                >
                  {/* Personal con Avatar y Nombre */}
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
                      <span className="font-semibold text-foreground">
                        {emp.nombreCompleto}
                      </span>
                    </div>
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
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
