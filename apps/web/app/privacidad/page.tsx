import { APP_NAME, COMPANY_NAME, SUPPORT_MAIL_ADDRESS } from "@calcom/lib/constants";
import { getTranslate } from "app/_utils";
import type { Metadata } from "next";
import { LegalDocument, LegalSection, TextLink } from "~/public/PublicPage";

export const metadata: Metadata = {
  title: `Política de privacidad | ${APP_NAME}`,
  description: `Qué datos usa ${APP_NAME}, para qué, y cómo verlos o borrarlos.`,
};

export default async function PrivacyPage() {
  const t = await getTranslate();

  return (
    <LegalDocument t={t} title="Política de privacidad" updatedAt="29 de diciembre de 2026">
      <p className="mt-6">
        {APP_NAME} es una agenda de turnos online de {COMPANY_NAME}, de Argentina, responsable de los datos que
        se describen acá. Esta política explica qué datos usamos, para qué, y cómo podés verlos o borrarlos.
      </p>

      <LegalSection title="Qué datos guardamos">
        <ul>
          <li>
            <strong>Si tenés una cuenta:</strong> tu nombre, correo, nombre de usuario, zona horaria, horarios
            de atención y tipos de reunión, más la foto y la descripción si las cargás. La contraseña se
            guarda de forma que nadie puede leerla.
          </li>
          <li>
            <strong>Si sacás un turno:</strong> tu nombre, correo, zona horaria y lo que completes en el
            formulario, como el teléfono o una nota. Los recibe el comercio o profesional con el que sacás el
            turno.
          </li>
          <li>
            <strong>Si pagás una seña:</strong> el monto, el estado y el número del pago. Los datos de tu
            tarjeta los cargás en MercadoPago; {APP_NAME} no los recibe.
          </li>
          <li>
            <strong>Registros técnicos</strong> del servidor, para detectar errores y abusos.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Datos de tu cuenta de Google">
        <p>Si entrás con Google o conectás Google Calendar, usamos:</p>
        <ul>
          <li>
            <strong>Tu nombre, correo y foto de perfil,</strong> para crear tu cuenta y que puedas entrar sin
            contraseña.
          </li>
          <li>
            <strong>La lista de tus calendarios y tus horarios ocupados,</strong> para no ofrecer un horario
            que ya tenés tomado.
          </li>
          <li>
            <strong>Los eventos de tus turnos,</strong> para crearlos, cambiarlos o cancelarlos en tu
            calendario.
          </li>
        </ul>
        <p>
          Guardamos el permiso de acceso que nos da Google, qué calendarios elegiste y el identificador de los
          eventos que creamos. No guardamos una copia del resto de tu calendario.
        </p>
        <p>
          No vendemos estos datos, no los usamos para publicidad ni para entrenar modelos de inteligencia
          artificial, y ninguna persona los lee, salvo que nos lo pidas para resolver un problema, por
          seguridad o porque la ley nos obligue.
        </p>
        <p>
          El uso que hace {APP_NAME} de la información recibida de las API de Google cumple la{" "}
          <TextLink href="https://developers.google.com/terms/api-services-user-data-policy">
            Política de datos del usuario de los servicios de API de Google
          </TextLink>
          , incluidos los requisitos de uso limitado.
        </p>
        <p lang="en">
          {APP_NAME}&apos;s use and transfer to any other app of information received from Google APIs will
          adhere to the Google API Services User Data Policy, including the Limited Use requirements.
        </p>
        <p>
          Para cortar el acceso, quitá Google Calendar en Aplicaciones, dentro de {APP_NAME}, o hacelo desde{" "}
          <TextLink href="https://myaccount.google.com/permissions">los permisos de tu cuenta de Google</TextLink>
          .
        </p>
      </LegalSection>

      <LegalSection title="Con quién los compartimos">
        <p>No vendemos tus datos. Los compartimos solo con quienes hacen falta para que el turno funcione:</p>
        <ul>
          <li>El comercio o profesional y la persona que saca el turno, que ven los datos de ese turno.</li>
          <li>Google, si el comercio conectó su calendario: el evento incluye el nombre y el correo del cliente.</li>
          <li>MercadoPago, si hay una seña: recibe el correo de quien paga y el monto.</li>
          <li>DonWeb, donde está alojado {APP_NAME}, y el servicio que envía nuestros correos.</li>
          <li>Una autoridad, cuando la ley nos obligue.</li>
        </ul>
        <p>Google y MercadoPago pueden procesar datos fuera de Argentina, según sus propias políticas.</p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Usamos solo las necesarias para mantener tu sesión abierta y recordar tus preferencias. No usamos
          cookies de publicidad ni de seguimiento.
        </p>
      </LegalSection>

      <LegalSection title="Cuánto tiempo los guardamos">
        <p>
          Mientras tengas la cuenta. Si la eliminás desde tu perfil, en Configuración, se borran tus datos, tus
          turnos y tus conexiones con Google y MercadoPago. Las copias de seguridad pueden conservarlos hasta
          31 días más.
        </p>
        <p>
          Si sacaste un turno sin tener cuenta, escribinos y borramos tus datos.
        </p>
      </LegalSection>

      <LegalSection title="Tus derechos">
        <p>
          Podés pedir ver, corregir o borrar tus datos escribiendo a{" "}
          <TextLink href={`mailto:${SUPPORT_MAIL_ADDRESS}`}>{SUPPORT_MAIL_ADDRESS}</TextLink>. Respondemos en
          los plazos de la Ley 25.326: 10 días corridos para verlos y 5 días hábiles para corregirlos o
          borrarlos.
        </p>
        <p>
          La Agencia de Acceso a la Información Pública, en su carácter de Órgano de Control de la Ley 25.326,
          tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en
          sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.
        </p>
      </LegalSection>

      <LegalSection title="Cambios">
        <p>
          Si cambiamos esta política, actualizamos la fecha de arriba. Si el cambio afecta cómo usamos tus
          datos, te avisamos por correo antes de que empiece a regir.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
