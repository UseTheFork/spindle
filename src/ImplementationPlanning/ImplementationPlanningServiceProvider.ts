import type { CommandConstructor } from "@spindle/Commands/Command";
import { ServiceProvider } from "@spindle/Foundation/ServiceProvider";
import { ImplementCommand } from "@spindle/ImplementationPlanning/Commands/ImplementCommand";
import { ImplementationPlanService } from "@spindle/ImplementationPlanning/Services/ImplementationPlanService";

export class ImplementationPlanningServiceProvider extends ServiceProvider {
  public static override commands(): readonly CommandConstructor[] {
    return [ImplementCommand];
  }

  public register(): void {
    this.app.singleton(ImplementationPlanService);
  }

  public async boot(): Promise<void> {}
}
