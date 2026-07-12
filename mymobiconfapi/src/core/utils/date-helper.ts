import * as moment from 'moment-timezone';
import { Atividade } from '../entities/atividade/atividade.entity';

export function obtemDiferencaEmDias(dataFinal: Date, dataInicial: Date) {
  const diferencaEmMs = dataFinal.getTime() - dataInicial.getTime();

  const diferencaEmDias = diferencaEmMs / (1000 * 60 * 60 * 24); // days

  return diferencaEmDias;
}

export function obtemDuracaoEvento(dataFinal: Date, dataInicial: Date) {
  const dataFinalTruncada = new Date(
    dataFinal.getFullYear(),
    dataFinal.getMonth(),
    dataFinal.getDate()
  );
  const dataInicialTruncada = new Date(
    dataInicial.getFullYear(),
    dataInicial.getMonth(),
    dataInicial.getDate()
  );

  const diferencaEmMs =
    dataFinalTruncada.getTime() - dataInicialTruncada.getTime();

  const diferencaEmDias = diferencaEmMs / (1000 * 60 * 60 * 24);

  return diferencaEmDias + 1;
}
export function parseDataString(data: string): Date {
  //Converte uma data no formato YYYY-MM-DD para objeto Date
  const [year, month, day] = data.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, day));
}

export function formatDataToLocalDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function getCurrentDayStart(): Date {
  const data = new Date();
  // data.setHours(data.getHours() - 3);
  const dataHoje = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate()
  );
  return dataHoje;
}

export function getCurrentDayEnd(): Date {
  const data = new Date();
  // data.setHours(data.getHours() - 3);
  const dataHoje = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate() + 1
  );

  dataHoje.setMilliseconds(dataHoje.getMilliseconds() - 1);
  return dataHoje;
}

export const convertAtividadeTimezone = (atividade: Atividade): Atividade => {
  //Temporário
  const dataFimAjustada = new Date(atividade.dataFim);
  dataFimAjustada.setHours(dataFimAjustada.getHours());

  const dataInicioAjustada = new Date(atividade.dataInicio);
  dataInicioAjustada.setHours(dataInicioAjustada.getHours());

  return {
    ...atividade,
    dataFim: moment(dataFimAjustada).tz('America/Sao_Paulo').format(),
    dataInicio: moment(dataInicioAjustada).tz('America/Sao_Paulo').format(),
  } as unknown as Atividade;
};

export const isBetween = (date: Date, start: Date, end: Date) => {
  return date >= start && date <= end;
};

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}
