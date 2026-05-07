from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Plant, Resource, Material, BOM, Routing, ProductionOrder, OperationPlan, ResourceCalendar, Inventory
from schemas import (
    PlantCreate, PlantResponse,
    ResourceCreate, ResourceResponse,
    MaterialCreate, MaterialResponse,
    BOMCreate, BOMResponse,
    RoutingCreate, RoutingResponse,
    ProductionOrderCreate, ProductionOrderResponse,
    OperationPlanResponse,
    ResourceCalendarCreate, ResourceCalendarResponse,
    InventoryCreate, InventoryResponse,
    ScheduleRequest, ScheduleResponse
)
from datetime import datetime
from typing import List, Optional
# from solver.aps_scheduler import APScheduler, MRPProcessor

router = APIRouter(prefix="/api/aps", tags=["aps"])

@router.post("/plants", response_model=PlantResponse)
def create_plant(plant: PlantCreate, db: Session = Depends(get_db)):
    existing = db.query(Plant).filter(Plant.code == plant.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="工厂编码已存在")
    
    db_plant = Plant(
        user_id=1,
        name=plant.name,
        code=plant.code,
        description=plant.description,
        location=plant.location,
        capacity=plant.capacity
    )
    db.add(db_plant)
    db.commit()
    db.refresh(db_plant)
    return db_plant

@router.get("/plants", response_model=List[PlantResponse])
def list_plants(db: Session = Depends(get_db)):
    return db.query(Plant).all()

@router.get("/plants/{plant_id}", response_model=PlantResponse)
def get_plant(plant_id: int, db: Session = Depends(get_db)):
    plant = db.query(Plant).filter(Plant.id == plant_id).first()
    if not plant:
        raise HTTPException(status_code=404, detail="工厂不存在")
    return plant

@router.post("/resources", response_model=ResourceResponse)
def create_resource(resource: ResourceCreate, db: Session = Depends(get_db)):
    existing = db.query(Resource).filter(Resource.code == resource.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="资源编码已存在")
    
    db_resource = Resource(
        user_id=1,
        plant_id=resource.plant_id,
        name=resource.name,
        code=resource.code,
        type=resource.type,
        capacity=resource.capacity,
        efficiency=resource.efficiency,
        setup_time=resource.setup_time,
        available=resource.available,
        calendar_id=resource.calendar_id
    )
    db.add(db_resource)
    db.commit()
    db.refresh(db_resource)
    return db_resource

@router.get("/resources", response_model=List[ResourceResponse])
def list_resources(plant_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Resource)
    if plant_id:
        query = query.filter(Resource.plant_id == plant_id)
    return query.all()

@router.post("/materials", response_model=MaterialResponse)
def create_material(material: MaterialCreate, db: Session = Depends(get_db)):
    existing = db.query(Material).filter(Material.code == material.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="物料编码已存在")
    
    db_material = Material(
        user_id=1,
        code=material.code,
        name=material.name,
        description=material.description,
        unit=material.unit,
        safety_stock=material.safety_stock,
        lead_time=material.lead_time
    )
    db.add(db_material)
    db.commit()
    db.refresh(db_material)
    return db_material

@router.get("/materials", response_model=List[MaterialResponse])
def list_materials(db: Session = Depends(get_db)):
    return db.query(Material).all()

@router.post("/boms", response_model=BOMResponse)
def create_bom(bom: BOMCreate, db: Session = Depends(get_db)):
    db_bom = BOM(
        user_id=1,
        parent_code=bom.parent_code,
        component_code=bom.component_code,
        quantity=bom.quantity,
        scrap=bom.scrap,
        offset_days=bom.offset_days
    )
    db.add(db_bom)
    db.commit()
    db.refresh(db_bom)
    return db_bom

@router.get("/boms", response_model=List[BOMResponse])
def list_boms(parent_code: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(BOM)
    if parent_code:
        query = query.filter(BOM.parent_code == parent_code)
    return query.all()

@router.post("/routings", response_model=RoutingResponse)
def create_routing(routing: RoutingCreate, db: Session = Depends(get_db)):
    db_routing = Routing(
        user_id=1,
        material_code=routing.material_code,
        operation_seq=routing.operation_seq,
        operation_name=routing.operation_name,
        resource_code=routing.resource_code,
        setup_time=routing.setup_time,
        run_time=routing.run_time,
        queue_time=routing.queue_time,
        wait_time=routing.wait_time,
        move_time=routing.move_time
    )
    db.add(db_routing)
    db.commit()
    db.refresh(db_routing)
    return db_routing

@router.get("/routings", response_model=List[RoutingResponse])
def list_routings(material_code: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Routing)
    if material_code:
        query = query.filter(Routing.material_code == material_code)
    return query.order_by(Routing.operation_seq).all()

@router.post("/production-orders", response_model=ProductionOrderResponse)
def create_production_order(order: ProductionOrderCreate, db: Session = Depends(get_db)):
    existing = db.query(ProductionOrder).filter(ProductionOrder.order_no == order.order_no).first()
    if existing:
        raise HTTPException(status_code=400, detail="生产订单号已存在")
    
    db_order = ProductionOrder(
        user_id=1,
        order_no=order.order_no,
        material_code=order.material_code,
        quantity=order.quantity,
        due_date=order.due_date,
        start_date=order.start_date,
        priority=order.priority,
        plant_id=order.plant_id
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    return db_order

@router.get("/production-orders", response_model=List[ProductionOrderResponse])
def list_production_orders(status: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(ProductionOrder)
    if status:
        query = query.filter(ProductionOrder.status == status)
    return query.all()

@router.post("/calendars", response_model=ResourceCalendarResponse)
def create_calendar(calendar: ResourceCalendarCreate, db: Session = Depends(get_db)):
    existing = db.query(ResourceCalendar).filter(ResourceCalendar.code == calendar.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="日历编码已存在")
    
    db_calendar = ResourceCalendar(
        user_id=1,
        name=calendar.name,
        code=calendar.code,
        workdays=calendar.workdays,
        start_time=calendar.start_time,
        end_time=calendar.end_time,
        break_start=calendar.break_start,
        break_end=calendar.break_end
    )
    db.add(db_calendar)
    db.commit()
    db.refresh(db_calendar)
    return db_calendar

@router.get("/calendars", response_model=List[ResourceCalendarResponse])
def list_calendars(db: Session = Depends(get_db)):
    return db.query(ResourceCalendar).all()

@router.post("/inventories", response_model=InventoryResponse)
def create_inventory(inventory: InventoryCreate, db: Session = Depends(get_db)):
    db_inventory = Inventory(
        user_id=1,
        material_code=inventory.material_code,
        location=inventory.location,
        quantity=inventory.quantity,
        batch_no=inventory.batch_no,
        expiry_date=inventory.expiry_date
    )
    db.add(db_inventory)
    db.commit()
    db.refresh(db_inventory)
    return db_inventory

@router.get("/inventories", response_model=List[InventoryResponse])
def list_inventories(material_code: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Inventory)
    if material_code:
        query = query.filter(Inventory.material_code == material_code)
    return query.all()

@router.post("/schedule", response_model=ScheduleResponse)
def run_schedule(request: ScheduleRequest, db: Session = Depends(get_db)):
    try:
        orders = []
        if request.order_ids:
            for order_id in request.order_ids:
                order = db.query(ProductionOrder).filter(ProductionOrder.id == order_id).first()
                if order:
                    orders.append({
                        'id': order.id,
                        'order_no': order.order_no,
                        'material_code': order.material_code,
                        'quantity': order.quantity,
                        'due_date': order.due_date,
                        'priority': order.priority
                    })
        else:
            all_orders = db.query(ProductionOrder).all()
            orders = [{
                'id': o.id,
                'order_no': o.order_no,
                'material_code': o.material_code,
                'quantity': o.quantity,
                'due_date': o.due_date,
                'priority': o.priority
            } for o in all_orders]
        
        routings = []
        for order in orders:
            routing_list = db.query(Routing).filter(Routing.material_code == order['material_code']).all()
            for r in routing_list:
                routings.append({
                    'material_code': r.material_code,
                    'operation_seq': r.operation_seq,
                    'operation_name': r.operation_name,
                    'resource_code': r.resource_code,
                    'setup_time': r.setup_time,
                    'run_time': r.run_time
                })
        
        resource_codes = request.resource_codes or []
        resources = []
        if resource_codes:
            for code in resource_codes:
                resource = db.query(Resource).filter(Resource.code == code).first()
                if resource:
                    resources.append({
                        'code': resource.code,
                        'capacity': resource.capacity,
                        'efficiency': resource.efficiency
                    })
        else:
            all_resources = db.query(Resource).all()
            resources = [{
                'code': r.code,
                'capacity': r.capacity,
                'efficiency': r.efficiency
            } for r in all_resources]
        
        scheduler = APScheduler()
        result = scheduler.schedule(
            orders,
            routings,
            resources,
            start_date=request.start_date,
            objective=request.objective
        )
        
        db.query(OperationPlan).filter(OperationPlan.order_id.in_([o['id'] for o in orders])).delete()
        
        for op_plan in result['operation_plans']:
            db_op = OperationPlan(
                user_id=1,
                order_id=op_plan['order_id'],
                operation_seq=op_plan['operation_seq'],
                resource_code=op_plan['resource_code'],
                start_time=op_plan['start_time'],
                end_time=op_plan['end_time'],
                status=op_plan['status'],
                completed_qty=op_plan['completed_qty']
            )
            db.add(db_op)
        
        db.commit()
        
        return ScheduleResponse(
            status=result['status'],
            makespan=result['makespan'],
            total_setup_time=result['total_setup_time'],
            resource_utilization=result['resource_utilization']
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/operation-plans", response_model=List[OperationPlanResponse])
def list_operation_plans(order_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(OperationPlan)
    if order_id:
        query = query.filter(OperationPlan.order_id == order_id)
    return query.order_by(OperationPlan.order_id, OperationPlan.operation_seq).all()

@router.get("/gantt-data")
def get_gantt_data(db: Session = Depends(get_db)):
    op_plans = db.query(OperationPlan).all()
    orders = db.query(ProductionOrder).all()
    resources = db.query(Resource).all()
    
    order_map = {o.id: o for o in orders}
    resource_map = {r.code: r for r in resources}
    
    gantt_data = []
    for op in op_plans:
        order = order_map.get(op.order_id)
        resource = resource_map.get(op.resource_code)
        
        gantt_data.append({
            'id': op.id,
            'order_id': op.order_id,
            'order_no': order.order_no if order else '',
            'material_code': order.material_code if order else '',
            'operation_seq': op.operation_seq,
            'resource_code': op.resource_code,
            'resource_name': resource.name if resource else '',
            'start': op.start_time.isoformat() if op.start_time else None,
            'end': op.end_time.isoformat() if op.end_time else None,
            'status': op.status
        })
    
    return {'data': gantt_data}

@router.post("/mrp")
def run_mrp(db: Session = Depends(get_db)):
    orders = db.query(ProductionOrder).all()
    boms = db.query(BOM).all()
    inventories = db.query(Inventory).all()
    materials = db.query(Material).all()
    
    orders_list = [{
        'id': o.id,
        'material_code': o.material_code,
        'quantity': o.quantity,
        'due_date': o.due_date
    } for o in orders]
    
    boms_list = [{
        'parent_code': b.parent_code,
        'component_code': b.component_code,
        'quantity': b.quantity,
        'scrap': b.scrap,
        'offset_days': b.offset_days
    } for b in boms]
    
    inventories_list = [{
        'material_code': i.material_code,
        'quantity': i.quantity
    } for i in inventories]
    
    materials_dict = {m.code: {
        'name': m.name,
        'safety_stock': m.safety_stock,
        'lead_time': m.lead_time
    } for m in materials}
    
    lead_times = {m.code: m.lead_time for m in materials}
    
    mrp_processor = MRPProcessor()
    net_requirements = mrp_processor.calculate_requirements(
        orders_list, boms_list, inventories_list, materials_dict, lead_times
    )
    
    planned_orders = mrp_processor.generate_planned_orders(
        net_requirements, datetime.now()
    )
    
    return {
        'net_requirements': net_requirements,
        'planned_orders': planned_orders
    }