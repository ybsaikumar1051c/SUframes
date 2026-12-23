import Hero from '../components/sections/Hero.jsx'
import Services from '../components/sections/Services.jsx'
import Portfolio from '../components/sections/Portfolio.jsx'
import HowItWorks from '../components/sections/HowItWorks.jsx'
import Pricing from '../components/sections/Pricing.jsx'
import WhyChooseUs from '../components/sections/WhyChooseUs.jsx'
import About from '../components/sections/About.jsx'
import Testimonials from '../components/sections/Testimonials.jsx'
import Contact from '../components/sections/Contact.jsx'

// Section ids used by navigation: #home #services #portfolio #pricing #about #contact (+ #how-it-works #why-us #testimonials)
export default function Home() {
  return (
    <>
      <Hero />
      <Services />
      <Portfolio />
      <HowItWorks />
      <Pricing />
      <WhyChooseUs />
      <About />
      <Testimonials />
      <Contact />
    </>
  )
}
