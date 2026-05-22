import StructuralNormalizedChart from "@/components/StructuralNormalizedChart";
import StructuralIndexChart from "@/components/StructuralIndexChart";
import ContributionsChart from "@/components/ContributionsChart";
import DebtCycleChart from "@/components/DebtCycleChart";
import MacroScatter from "@/components/MacroScatter";
import DataTable from "@/components/DataTable";
import { transformAll } from "@/lib/transform";
import Card from "@/components/Card";
import { countries } from "@/lib/countries";

export const dynamicParams = false;

export async function generateStaticParams() {
  return countries.map((country) => ({
    country: country.code
  }));
}

async function getCountryData(country: string) {
  const res = await fetch(
    `http://host.docker.internal:8000/country/${country.toUpperCase()}`,
    {
      cache: "force-cache",
    }
  );

  if (!res.ok) {
    throw new Error("Failed to fetch");
  }

  return res.json();
}

export default async function Page({
  params,
}: {
  params: any;
}) {

  const paramsResult = await params;

  const raw = await getCountryData(paramsResult.country);
  const data = transformAll(raw);

  const country = countries.find((x) => x.code == paramsResult.country)

  return (
  <div className="space-y-16">

    {/* Título */}
    <div>
      <h1 className="text-3xl font-semibold tracking-tight uppercase">
        {country?.name} | Análisis Macroeconómico
      </h1>
      <p className="text-neutral-500 mt-2">
        <section>
          <h3>Sobre el modelo</h3>

          <p>
            Todo análisis macroeconómico parte de una <strong>filosofía económica</strong>.
            No existe una única forma “correcta” de evaluar la prosperidad o el valor de un país:
            cada enfoque selecciona qué variables considera centrales, cómo las pondera y qué
            interpretación hace de los ciclos económicos. Por ello, antes de analizar datos,
            es necesario definir el marco conceptual desde el cual se realizará la evaluación.
          </p>

          <p>
            La empresa deberá elegir explícitamente la filosofía económica que considere más
            adecuada para sus objetivos estratégicos, y construir sus análisis sobre esa base.
            Existen múltiples corrientes y metodologías posibles. En este modelo se adopta el
            enfoque desarrollado por Ray Dalio, por su aplicabilidad práctica, su coherencia
            interna y su utilidad para la evaluación de proyectos de inversión con los datos
            disponibles.
          </p>

          <p>
            Según Dalio, la prosperidad de un país puede analizarse en dos grandes dimensiones
            complementarias:
          </p>

          <h4>1. Tendencia Estructural (Structural Trend)</h4>
          <p>
            Evalúa los factores estructurales que determinan el valor intrínseco de una nación
            a largo plazo. Incluye variables como el nivel educativo, la competitividad
            internacional, la innovación y el desarrollo tecnológico, el peso relativo en el
            PBI mundial, la participación en el comercio global, la fortaleza militar, la
            capacidad de actuar como centro financiero y la condición de moneda de reserva.
            Esta dimensión busca capturar la capacidad estructural de generación de riqueza
            y poder en el tiempo.
          </p>

          <h4>2. Ciclo de Deuda (Debt Cycle)</h4>
          <p>
            Describe los movimientos cíclicos de la economía asociados a la expansión y
            contracción del crédito. Para Dalio, los ciclos económicos no son fenómenos
            aleatorios, sino el resultado de dinámicas de endeudamiento que impulsan fases
            de crecimiento y posterior ajuste. El análisis del ciclo de deuda permite
            comprender en qué etapa del proceso se encuentra un país y cuáles son los
            riesgos y oportunidades asociados.
          </p>

          <p>
            Este proyecto integra ambas dimensiones —estructura y ciclo— para ofrecer una
            visión sintética pero rigurosa del posicionamiento macroeconómico de cada país,
            combinando perspectiva de largo plazo con diagnóstico coyuntural.
          </p>
        </section>
      </p>
    </div>

    {/* Conclusiones */}
    <div>
      <h1 className="text-xl font-semibold tracking-tight uppercase">
        Conclusiones
      </h1>
      <p className="text-neutral-500 mt-2">
        La matriz estratégica indica el recorrido macroeconómico de la nación.
        Los mejores países son paises cuya tendencia es ir hacia el cuadrante superior derecho
      </p>
    </div>

    <Card title="Matriz estratégica">
      <MacroScatter data={data.matrix} />
    </Card>

    {/* Análisis */}
    <div>
      <h1 className="text-xl font-semibold tracking-tight uppercase">
        Análisis
      </h1>
      <p className="text-neutral-500 mt-2">
        El análisis tiene dos partes fundamentales. 
        Por un lado, se analiza la estabilidad estructural. Dicha estabilidad está en función de criterios como educaicón, ser moneda de reserva, entre otros.
        Por otro lado, el análisis del ciclo de deuda consiste en examinar el uso de deuda pública y privada para la expansión del PBI.
      </p>
    </div>

    <Card title="Tendencia estructural">
      <StructuralIndexChart data={data.structuralIndex} />
    </Card>

    <Card title="Drivers de tendencia estructural">
      <ContributionsChart data={data.contributions} />
    </Card>

    <Card title="Ciclo de deuda">
      <DebtCycleChart data={data.debtCycle} />
    </Card>

    {/* Anexos */}
    <div>
      <h1 className="text-xl font-semibold tracking-tight uppercase">
        Anexos
      </h1>
      <p className="text-neutral-500 mt-2">
        Fuentes de datos de los gráficos
      </p>
    </div>

    <Card title="Indicadores estrucurales">
      <DataTable data={data.structuralNormalized} />
    </Card>

    <Card title="Tendencia estructural">
      <DataTable data={data.structuralIndex} />
    </Card>

    <Card title="Contribuciones por indicador">
      <DataTable data={data.contributions} />
    </Card>

    <Card title="Ciclo de deuda">
      <DataTable data={data.debtCycle} />
    </Card>

    <Card title="Matriz estratégica">
      <DataTable data={data.matrix} />
    </Card>

  </div>
  );
}
