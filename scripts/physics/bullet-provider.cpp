// External fixed-step provider for the installed Physics qualification host.
// One submission is a cold-start native world. All state crosses the provider
// boundary explicitly. No warm-start cache or executable enters a .nexus file.
#include <btBulletDynamicsCommon.h>
#include <BulletDynamics/ConstraintSolver/btGeneric6DofSpring2Constraint.h>
#include <BulletDynamics/ConstraintSolver/btFixedConstraint.h>
#include <iomanip>
#include <iostream>
#include <memory>
#include <vector>
#include <cmath>

template<class T> T read() {
    T v;
    if (!(std::cin >> v)) throw std::runtime_error("truncated submission");
    return v;
}
btScalar number() {
    auto n=read<btScalar>();
    if (!std::isfinite(n)) throw std::runtime_error("non-finite submission");
    return n;
}
btVector3 vector3() {
    const auto x=number(), y=number(), z=number();
    return btVector3(x,y,z);
}
btTransform transform() {
    const auto p=vector3(), q=vector3();
    return btTransform(btQuaternion(q.x(),q.y(),q.z(),number()).normalized(),p);
}
void write(const btVector3& v) {
    std::cout << ' ' << v.x() << ' ' << v.y() << ' ' << v.z();
}
int main() try {
    const auto dt=number();
    const int count=read<int>(), links=read<int>();
    if (count<1||count>1024||links<0||links>1024||dt<=0||dt>1./15) return 2;
    btDefaultCollisionConfiguration config;
    btCollisionDispatcher dispatcher(&config);
    btDbvtBroadphase broadphase;
    btSequentialImpulseConstraintSolver solver;
    std::vector<std::unique_ptr<btCollisionShape>> shapes;
    std::vector<std::unique_ptr<btRigidBody>> bodies;
    std::vector<std::unique_ptr<btTypedConstraint>> joints;
    std::vector<btJointFeedback> feedback(links);
    btDiscreteDynamicsWorld world(&dispatcher,&broadphase,&solver,&config);
    world.setGravity(btVector3(0,0,0));
    world.getSolverInfo().m_numIterations=60;
    for(int i=0;i<count;i++) {
        auto mass=number(), radius=number();
        auto inertia=vector3();
        if (radius>0) shapes.emplace_back(new btSphereShape(radius));
        else shapes.emplace_back(new btEmptyShape());
        auto* b=new btRigidBody(mass,nullptr,shapes.back().get(),inertia);
        bodies.emplace_back(b);
        b->setUserIndex(i);
        b->setCenterOfMassTransform(transform());
        b->setLinearVelocity(vector3());
        b->setAngularVelocity(vector3());
        b->applyCentralForce(vector3());
        b->applyTorque(vector3());
        b->applyCentralImpulse(vector3());
        b->applyTorqueImpulse(vector3());
        b->setActivationState(DISABLE_DEACTIVATION);
        world.addRigidBody(b);
    }
    for(int i=0;i<links;i++) {
        const auto kind=read<std::string>();
        auto& a=*bodies.at(read<int>());
        auto& b=*bodies.at(read<int>());
        auto fa=transform(), fb=transform();
        if(kind=="cone-twist") {
            auto* j=new btConeTwistConstraint(a,b,fa,fb);
            joints.emplace_back(j);
            auto cone=number(), twist=number();
            j->setLimit(cone,cone,twist,1.,.3,1.);
        } else if(kind=="fixed") {
            joints.emplace_back(new btFixedConstraint(a,b,fa,fb));
        } else {
            auto* j=new btGeneric6DofSpring2Constraint(a,b,fa,fb);
            joints.emplace_back(j);
            // Nexus measures B relative to A. Bullet's linear motor uses A-B.
            for(int axis=0;axis<6;axis++) j->setLimit(axis,1,-1);
            if(kind=="limit") {
                auto lo=number(), hi=number();
                j->setLimit(0,lo,hi);
            } else if(kind=="motor") {
                j->enableMotor(0,true);
                j->setTargetVelocity(0,-number());
                j->setMaxMotorForce(0,number());
            } else if(kind=="drive") {
                j->enableMotor(0,true);
                j->setServo(0,true);
                j->setServoTarget(0,number());
                j->setTargetVelocity(0,number());
                j->setMaxMotorForce(0,number());
            } else if(kind=="spring") {
                j->enableSpring(0,true);
                j->setEquilibriumPoint(0,number());
                j->setStiffness(0,number(),false);
                j->setDamping(0,number(),false);
            } else return 3;
        }
        auto* joint=joints.back().get();
        joint->setJointFeedback(&feedback[i]);
        joint->enableFeedback(true);
        world.addConstraint(joint,!read<int>());
    }
    if(world.stepSimulation(dt,0)!=1) return 4;
    std::cout << std::setprecision(17) << btGetVersion() << '\n';
    for(auto& b:bodies) {
        auto t=b->getCenterOfMassTransform();
        auto q=t.getRotation();
        write(t.getOrigin());
        std::cout << ' ' << q.x() << ' ' << q.y() << ' ' << q.z() << ' ' << q.w();
        write(b->getLinearVelocity());write(b->getAngularVelocity());
        std::cout << '\n';
    }
    // Bullet exposes converged joint feedback in N and N*m. Convert exactly
    // once to impulse vectors for the Engine's nativeReactions contract.
    for(auto& f:feedback) {
        write(f.m_appliedForceBodyB*dt);
        write(f.m_appliedTorqueBodyB*dt);
        std::cout << '\n';
    }
    for(int i=0;i<dispatcher.getNumManifolds();i++) {
        auto* m=dispatcher.getManifoldByIndexInternal(i);
        for(int k=0;k<m->getNumContacts();k++) {
            auto& p=m->getContactPoint(k);
            std::cout << m->getBody0()->getUserIndex() << ' ' << m->getBody1()->getUserIndex();
            write(p.getPositionWorldOnB()); write(p.m_normalWorldOnB);
            std::cout << ' ' << p.getAppliedImpulse() << '\n';
        }
    }
    for(auto& j:joints)world.removeConstraint(j.get());
    for(auto& b:bodies)world.removeRigidBody(b.get());
} catch(const std::exception& e) {
    std::cerr << e.what() << '\n';
    return 5;
}
