
class Main implements EventListenerObject,ResponseListener{
    public persona: Persona;
    public fw: FrameWork;
    constructor() {

        this.persona = new Persona("Matias", "Ramos", 321321);
        this.fw = new FrameWork();
    }




    handleEvent(object: Event): void {

       
        let elementoClick: HTMLInputElement = <HTMLInputElement>object.target;
      
        if (elementoClick.id.startsWith("cb_")) {
            console.log(elementoClick.type);
            console.log("Se hizo click sobre un switch");
            //let disp: Device = new Device();
            console.log(elementoClick.id.substring(3));

            console.log("Consulta id" ,elementoClick.getAttribute("miAttr"));
            console.log(elementoClick.checked);

            let disp: Device = new Device();
            disp.id = parseInt(elementoClick.id.substring(3));
            disp.state = elementoClick.checked;

            this.cambiarEstado(disp);
        }else{
        
            this.buscarDevices();
        }


      /*
            
        let iNombre: HTMLInputElement = document.getElementById("iNombre"); 
        this.persona.modificarNombre(iNombre.value);

        let parrafo: HTMLElement = document.getElementById("parrafo"); 
        console.log(parrafo.innerHTML)
        alert("se hizo click " + this.persona.getNombre()); 
        parrafo.innerHTML = "se hizo click " + this.persona.getNombre();
        
        
         
        
        div.hidden = true;
    
        
*/
     
    }

    handlerResponse(status: number, resutl: string): void {
        
        if (status == 200) {
                    
                    let ul: HTMLElement = document.getElementById("dFormulario"); 
                    //console.log(consulta.responseText);

                    let devices:Array<Device> = JSON.parse(resutl);
                    
                    for (let s of devices) {
                        let item: string = '';
                        
                        item += `<li class="collection-item avatar">`
                            
                        if (s.type == 1) {
                            item += `<img src="./static/images/lightbulb.png" alt="" class="circle">`;
                        } else {
                            item += `<img src="./static/images/window.png" alt="" class="circle">`;
                        }
                        item += `
                            <span class="titulo">${s.name}</span>
                                 <p>${s.description}
                                 </p>
                        
                           <a href="#!" class="secondary-content">`;
                           
                        if (s.state == true) {
                            item+= `<div class="switch">
                                        <label>
                                        Off
                                        <input id="cb_${s.id}" miAttr="${s.id}" type="checkbox" checked>
                                        <span class="lever"></span>
                                        On
                                        </label>
                                    </div>`
                        } else {
                             item+= `<div class="switch">
                                        <label>
                                        Off
                                        <input id="cb_${s.id}" miAttr="${s.id}"  type="checkbox">
                                        <span class="lever"></span>
                                        On
                                        </label>
                                    </div>`
                        }
                                  
                           
                         item+=  ` </a>
                        </li>`;

                        
                        ul.innerHTML += item;
      
                    
  
                    }
                    
                    for (let s of devices) {
                        let cbSwitch: HTMLInputElement = document.getElementById("cb_"+s.id);
                            cbSwitch.addEventListener("click", this);
                    }
                } else {
                    console.log("Algo salio mal " + status);
                }                
                
            }
    
    
    private cambiarEstado(disp:Device): void{
        //this.fw.ejecutarRequest("POST", "http://localhost:8000/cambiarEstado",this,disp)
         let consulta: XMLHttpRequest = new XMLHttpRequest();
        
        consulta.onreadystatechange = () => {
            if (consulta.readyState == 4) {
                if (consulta.status == 200) {
                    M.toast({ html: 'Actualizo correctamente' , classes: 'rounded correcto'})
                } else {
                    M.toast({ html: '<span class="titulo">Error al cambiar el estado<span>', classes: 'titulo' })
                }
            }
        };
        consulta.open("POST", "http://localhost:8000/cambiarEstado", true);
        consulta.setRequestHeader("Content-Type", "application/json");
        
        consulta.send(JSON.stringify(disp));

    }


    private buscarDevices(): void {
     
        thisfw.ejecutarRequest("GET", "http://localhost:8000/devices", this); 
       
               

        console.log("Termine de hacer la consulta");
    }
}


declare var M;
window.addEventListener("load", () => {
    let miClase: Main = new Main();
    let boton: HTMLInputElement = document.getElementById("btn");
    boton.addEventListener("click", miClase);

    let btnGuardar: HTMLInputElement = document.getElementById("btnGuardar");

    btnGuardar.addEventListener("click", miClase);
  
    let personasJson = [{"nombre": 'matias', 'edad': 38 },{'edad':23,'nombre':'Ramos'}];
    

    let personaStr = JSON.stringify(personasJson);


    let modal: HTMLElement = document.getElementById("modal1");
    M.Modal.init(modal, null);



  



    
    
  

    
});


 
