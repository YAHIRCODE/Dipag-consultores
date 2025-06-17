import { Controller, Get } from '@nestjs/common';

@Controller({})
export class TasksController {
  // This controller will handle task-related routes
  // For example, you can define methods for creating, updating, deleting, and retrieving tasks
  // Each method can be decorated with appropriate HTTP method decorators like @Get(), @Post(), etc.
  @Get('/tasks') // indicamos como se llama la url
  getTasks() {
    return 'This will return a list of tasks';
  }
  //para que púeda ser visitado tenemos que espesificar con cual metodo va ser especificado
  @Get('/') // indicamos como se llama la url
  index() {
    // podemos que busque en la base de datos
    //peticion a otro backend o api
    return 'pagina inicial';
  }
}
