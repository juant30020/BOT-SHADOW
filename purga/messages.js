'use strict';

const MESSAGES = {
  start: [
    '[ SISTEMA DE EMERGENCIA ]\n\nPROTOCOLO LA PURGA ACTIVADO.\nLa lista inicial ha sido sellada y el reloj ya está corriendo.',
    '[ NÚCLEO DE VIGILANCIA ]\n\nEl registro de actividad está abierto.\nCada señal humana deja una marca en el sistema.',
    '[ RED SOMBRA ]\n\nLa ventana de supervivencia comenzó.\nNo hay lugar para el silencio accidental.',
    '[ ALERTA DE RED ]\n\nParticipantes congelados.\nLos ingresos posteriores no alterarán esta ronda.',
    '[ CONSOLA CENTRAL ]\n\nVeinticuatro horas de registro verificable.\nMantén activa tu presencia.',
    '[ PROTOCOLO OBSIDIANA ]\n\nLa auditoría nocturna se ha desplegado.\nEl sistema no persigue: documenta.',
  ],
  reminder: [
    '[ ALERTA CRÍTICA ]\n\nEl tiempo disponible está disminuyendo.\nUna señal basta para quedar registrado.',
    '[ SISTEMA CENTRAL ]\n\nEl contador sigue vivo.\nEl silencio continúa bajo observación.',
    '[ TERMINAL DE SUPERVIVENCIA ]\n\nAún hay tiempo, pero la ventana se estrecha.',
    '[ CANAL DE EMERGENCIA ]\n\nRegistra actividad antes de que el reloj cierre el perímetro.',
    '[ NODO VIGILANTE ]\n\nLa red reconoce las señales auténticas.\nNo dejes tu registro vacío.',
    '[ ALERTA ROJA ]\n\nEl margen operativo se reduce.\nLa noche no guarda borradores.',
    '[ CONSOLA MILITAR ]\n\nEl sistema continúa en línea.\nEl silencio no es una confirmación.',
  ],
  finish: [
    '[ SISTEMA CENTRAL ]\n\nMODO DE REVISIÓN DESPLEGADO.\nEL RELOJ HA LLEGADO A CERO.\nLA PURGA HA FINALIZADO.',
    '[ CIERRE DE PROTOCOLO ]\n\nLa ventana de actividad fue clausurada.\nLos registros pasan a revisión privada.',
    '[ RED SOMBRA ]\n\nTransmisión finalizada.\nLa supervivencia registrada será consolidada.',
    '[ CONSOLA DE RESULTADOS ]\n\nLa fase activa terminó.\nNo se emitirán veredictos fuera de los datos observables.',
    '[ ARCHIVO NOCTURNO ]\n\nEl perímetro se cerró.\nLa lista de revisión quedó disponible para moderación autorizada.',
  ],
  cancel: [
    '[ INTERRUPCIÓN AUTORIZADA ]\n\nEl protocolo fue cancelado por el propietario.\nLos datos permanecen archivados.',
    '[ CONSOLA CENTRAL ]\n\nLa operación fue abortada de forma segura.\nNo habrá clasificación automática.',
    '[ SISTEMA DE CONTINGENCIA ]\n\nLa ronda se cerró antes de tiempo.\nEl historial conserva la evidencia reunida.',
  ],
  public: [
    '[ INFORME PÚBLICO ]\n\nLa red publica solo cifras generales.\nLos registros individuales permanecen protegidos.',
    '[ BOLETÍN DE SUPERVIVENCIA ]\n\nEl sistema comparte el balance, no las identidades.',
    '[ TRANSMISIÓN ABIERTA ]\n\nEstado general consolidado.\nLa revisión individual se mantiene en canal seguro.',
    '[ SEÑAL DE ESTADO ]\n\nLa noche deja estadísticas; los detalles se resguardan.',
  ],
  error: [
    '[ FALLA CONTROLADA ]\n\nEl sistema rechazó la operación para proteger la integridad del evento.',
    '[ ALERTA DE CONSISTENCIA ]\n\nLa solicitud no puede ejecutarse sin datos verificables.',
    '[ BLOQUEO DE SEGURIDAD ]\n\nAcción detenida. Ningún registro fue modificado.',
    '[ NODO AISLADO ]\n\nLa consola no encontró el recurso solicitado.',
  ],
  manual: [
    '[ AVISO DEL OPERADOR ]\n\nEl canal permanece bajo registro activo.',
    '[ MENSAJE DEL SISTEMA ]\n\nLa presencia verificable mantiene abierta la ruta de supervivencia.',
    '[ CANAL PRIORITARIO ]\n\nNo se requiere ruido; una actividad legítima deja constancia.',
    '[ TERMINAL ACTIVA ]\n\nLa auditoría sigue en marcha dentro de la ventana autorizada.',
    '[ PROTOCOLO DE PRESENCIA ]\n\nEl sistema no emite juicios: conserva señales verificadas.',
    '[ RED DE CONTINGENCIA ]\n\nLa supervisión continúa sin menciones masivas ni alarmas repetidas.',
    '[ ESTADO DEL PERÍMETRO ]\n\nEl registro está disponible hasta el cierre programado.',
    '[ BITÁCORA DIGITAL ]\n\nCada evento válido fortalece la trazabilidad del informe final.',
    '[ CANAL SEGURO ]\n\nLa revisión individual quedará reservada para moderación autorizada.',
    '[ CICLO DE VIGILANCIA ]\n\nLa red mantiene la cuenta regresiva bajo control.',
    '[ FIRMA DE ACTIVIDAD ]\n\nEl sistema conserva evidencia verificable sin convertir el canal en una alarma.',
  ],
};

function choose(kind, now = Date.now()) {
  const list = MESSAGES[kind] || MESSAGES.error;
  return list[Math.floor(now / 1000) % list.length];
}

module.exports = { MESSAGES, choose };
