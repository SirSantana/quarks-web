import Layout from '@/src/Components/Layout'
import styles from '@/styles/Landing.module.css'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import talleres from '@/src/data/talleres.json'

export default function Page404() {
  const router = useRouter()

  useEffect(() => {
    const partes = router?.asPath?.split("/");
    const idParte = partes[partes.length - 1];
    const id = idParte.split("-")[0];
    const taller = talleres?.talleres.find(el => el.id === id)
    if(taller){
      router.replace(`/${taller?.userName}`)
    }
  }, [])

  return (
    <Layout title={'Página no encontrada | Quarks'}>
      <div style={{ marginTop: '32px' }} className={styles.containerListTalleres}>
        <div className={styles.containerVariedadTalleres}>
          <div style={{ display: 'flex', gap: '40px', flexDirection: 'column', alignItems: 'center' }}>
            {/* carespejo.svg no existe en /public; se usa una ilustración que sí existe */}
            <img src='/taller-ilustration.webp' alt='Ilustración de un taller mecánico' className={styles.imgPrincipal} />
            <a style={{ fontSize: '14px', }} href="https://storyset.com/transport">Illustrations by Storyset</a>
          </div>
          <div style={{ display: 'flex', gap: '40px', flexDirection: 'column' }}>
            <h1 className={styles.title2}>Esta página no existe</h1>
            <p className={styles.subtitle2}>Es posible que el enlace esté mal escrito o que la página se haya movido.<br /> Vuelve al inicio para buscar talleres, servicios y herramientas para tu carro.</p>
            <Link className={styles.button} href={'/'} style={{ textDecoration: 'none', fontSize: '14px', color: 'white' }}>
              Regresar al inicio
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  )
}




