import {
  APP_NAME,
  COMPANY_NAME,
  SUPPORT_MAIL_ADDRESS,
  UNPAID_BOOKING_HOLD_MINUTES,
  WEBSITE_PRIVACY_POLICY_URL,
} from "@calcom/lib/constants";
import { getTranslate } from "app/_utils";
import type { Metadata } from "next";
import { LegalDocument, LegalSection, TextLink } from "~/public/PublicPage";

export const metadata: Metadata = {
  title: `Condiciones de servicio | ${APP_NAME}`,
  description: `Las reglas para usar ${APP_NAME}, sacar turnos y pagar señas.`,
};

export default async function TermsPage() {
  const t = await getTranslate();

  return (
    <LegalDocument t={t} title="Condiciones de servicio" updatedAt="29 de diciembre de 2026">
      <p className="mt-6">
        {APP_NAME} es una agenda de turnos online de {COMPANY_NAME}, de Argentina. Al crear una cuenta o sacar un
        turno aceptás estas condiciones y la{" "}
        <TextLink href={WEBSITE_PRIVACY_POLICY_URL}>política de privacidad</TextLink>.
      </p>

      <LegalSection title="Qué hace cada uno">
        <p>
          {APP_NAME} le permite a un comercio o profesional publicar sus horarios y recibir turnos. El servicio
          que reservás lo presta ese comercio, que responde por su calidad, su precio y por cumplir el turno.{" "}
          {APP_NAME} no es parte de ese acuerdo.
        </p>
      </LegalSection>

      <LegalSection title="Tu cuenta">
        <p>
          Cargá datos verdaderos, mantenelos al día y cuidá tu contraseña: sos responsable de lo que se haga con tu cuenta. Si creés que alguien más entró, avisanos.
        </p>
      </LegalSection>

      <LegalSection title="Señas">
        <ul>
          <li>
            Un comercio puede pedir una seña para confirmar el turno. Si no se paga en{" "}
            {UNPAID_BOOKING_HOLD_MINUTES} minutos, el turno se libera.
          </li>
          <li>
            La seña se paga por MercadoPago y va directo a la cuenta del comercio. {APP_NAME} no recibe ni
            retiene ese dinero, así que los reclamos por una seña se hacen al comercio que la cobró.
          </li>
          <li>
            En caso de no asistir al turno o cancelar antes, la seña no se devuelve. Hay una tolerancia de 10
            minutos: pasado ese tiempo, el turno se cancela y la seña no se devuelve.
          </li>
          <li>
            Nada de esto limita los derechos que te da la Ley 24.240 de Defensa del Consumidor.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Planes">
        <p>
          El plan gratuito incluye un tipo de reunión. Premium habilita el resto de las funciones, y su precio se
          informa antes de contratarlo.
        </p>
      </LegalSection>

      <LegalSection title="Qué no se puede hacer">
        <ul>
          <li>Usar {APP_NAME} para algo ilegal, para engañar o para enviar correo no deseado.</li>
          <li>Sacar turnos falsos o con datos de otra persona sin su permiso.</li>
          <li>Intentar entrar a cuentas ajenas o afectar el funcionamiento del servicio.</li>
        </ul>
        <p>Podemos suspender una cuenta que no cumpla estas reglas.</p>
      </LegalSection>

      <LegalSection title="Disponibilidad y responsabilidad">
        <p>
          Trabajamos para que {APP_NAME} funcione siempre, pero puede haber cortes por mantenimiento o por fallas
          propias o de terceros, como Google o MercadoPago. Respondemos por los daños que causemos dentro de lo
          que establece la ley.
        </p>
      </LegalSection>

      <LegalSection title="Dejar de usarlo">
        <p>
          Podés eliminar tu cuenta cuando quieras, desde tu perfil, en Configuración. Antes, avisales a los
          clientes que tengan turnos pendientes.
        </p>
      </LegalSection>

      <LegalSection title="Cambios, ley y contacto">
        <p>
          Si cambiamos estas condiciones, actualizamos la fecha de arriba y avisamos por correo a quienes tienen
          cuenta cuando el cambio sea importante. Se aplican las leyes de la República Argentina.
        </p>
        <p>
          Consultas y reclamos:{" "}
          <TextLink href={`mailto:${SUPPORT_MAIL_ADDRESS}`}>{SUPPORT_MAIL_ADDRESS}</TextLink>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
